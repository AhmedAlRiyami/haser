import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { dbAdmin } from "@/lib/db";
import { parseSms } from "@/lib/sms-parse";
import { applyTemplate } from "@/lib/sms-template";
import { resolveCategoryId } from "@/lib/resolve-category";

/**
 * POST /api/transactions/sms — authenticated via API key (iPhone Shortcut).
 *
 * 1. If a saved template for this sender matches the message cleanly AND the
 *    extracted account is one the user already has, auto-confirm: create the
 *    transaction directly and skip review.
 * 2. Otherwise parse heuristically and queue it for review (sms_inbox).
 *
 * Always responds quickly so the Shortcut never hangs.
 */
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? "";
  const apiKey = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!apiKey) {
    return NextResponse.json({ error: "Missing API key" }, { status: 401 });
  }

  const { data: user, error: userError } = await dbAdmin
    .from("users")
    .select("id")
    .eq("api_key", apiKey)
    .single();
  if (userError || !user) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  let body: { message?: unknown; sender?: unknown; receivedAt?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "Missing 'message'" }, { status: 422 });
  }
  const sender = typeof body.sender === "string" ? body.sender.trim() : "";
  const receivedAt = typeof body.receivedAt === "string" ? body.receivedAt : null;

  // ── 1. Auto-confirm via a saved template ──────────────────────────────────
  // Scope to the sender when one is supplied (precise); otherwise try all of
  // the user's templates. Auto-confirm still requires a known account.
  {
    let templatesQuery = dbAdmin
      .from("sms_templates")
      .select("id, pattern, default_type, use_count")
      .eq("user_id", user.id);
    if (sender) templatesQuery = templatesQuery.eq("sender", sender);
    const { data: templates } = await templatesQuery.order("use_count", { ascending: false });

    if (templates && templates.length) {
      const { data: accs } = await dbAdmin
        .from("transactions")
        .select("account")
        .eq("user_id", user.id);
      const knownAccounts = new Set((accs ?? []).map((a) => a.account));

      for (const t of templates) {
        const applied = applyTemplate(message, t.pattern, (t.default_type as "debit" | "credit") ?? "debit", receivedAt);
        if (!applied) continue;
        // A new/unrecognized account goes to review once, not silently in.
        if (!knownAccounts.has(applied.account)) continue;

        const txDate = new Date(applied.date);
        txDate.setSeconds(0, 0);

        // Same dedup window as the manual API: same fields within the minute.
        const { data: existing } = await dbAdmin
          .from("transactions")
          .select("id")
          .eq("user_id", user.id)
          .eq("account", applied.account)
          .eq("amount", applied.amount)
          .eq("merchant", applied.merchant)
          .eq("type", applied.type)
          .eq("transaction_date", txDate.toISOString())
          .maybeSingle();
        if (existing) {
          return NextResponse.json({ status: "duplicate", id: existing.id }, { status: 200 });
        }

        const categoryId = await resolveCategoryId(user.id, applied.merchant);
        const { data: tx, error: txError } = await dbAdmin
          .from("transactions")
          .insert({
            user_id: user.id,
            account: applied.account,
            amount: applied.amount,
            merchant: applied.merchant,
            type: applied.type,
            category_id: categoryId ?? null,
            source: "sms",
            transaction_date: txDate.toISOString(),
          })
          .select("id")
          .single();

        if (txError) {
          console.error("SMS auto-confirm insert error:", txError);
          break; // fall through to review rather than dropping the message
        }

        await dbAdmin
          .from("sms_templates")
          .update({ use_count: (t.use_count ?? 0) + 1 })
          .eq("id", t.id);

        return NextResponse.json({ status: "created", id: tx.id }, { status: 201 });
      }
    }
  }

  // ── 2. No template matched → parse heuristically and queue for review ──────
  const dedupHash = createHash("sha256")
    .update(`${user.id}|${sender ?? ""}|${message.replace(/\s+/g, " ")}`)
    .digest("hex");

  const { data: dupe } = await dbAdmin
    .from("sms_inbox")
    .select("id")
    .eq("user_id", user.id)
    .eq("dedup_hash", dedupHash)
    .eq("status", "pending")
    .maybeSingle();
  if (dupe) {
    return NextResponse.json({ status: "duplicate", id: dupe.id }, { status: 200 });
  }

  const parsed = parseSms(message, receivedAt);
  const categoryId = await resolveCategoryId(user.id, parsed.merchant);

  const { data: item, error: insertError } = await dbAdmin
    .from("sms_inbox")
    .insert({
      user_id: user.id,
      raw_message: message,
      sender: sender || null,
      received_at: receivedAt ? new Date(receivedAt).toISOString() : null,
      account: parsed.account,
      amount: parsed.amount,
      merchant: parsed.merchant,
      type: parsed.type,
      transaction_date: parsed.transactionDate,
      category_id: categoryId,
      confidence: parsed.confidence,
      missing_fields: parsed.missingFields,
      dedup_hash: dedupHash,
      status: "pending",
    })
    .select("id")
    .single();

  if (insertError) {
    console.error("SMS inbox insert error:", insertError);
    return NextResponse.json({ error: "Failed to queue message" }, { status: 500 });
  }

  return NextResponse.json(
    { status: "queued", id: item.id, missing_fields: parsed.missingFields },
    { status: 201 }
  );
}
