import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { dbAdmin } from "@/lib/db";
import { hashApiKey } from "@/lib/api-key";
import { parseSms, parseSelfTransfer } from "@/lib/sms-parse";
import { extractWithLocalModel } from "@/lib/ai-extract";
import { applyTemplate } from "@/lib/sms-template";
import { resolveCategoryId } from "@/lib/resolve-category";
import { detectRecurring } from "@/lib/recurring";
import { checkBudgetAlert } from "@/lib/budget-alert";
import { sendBudgetAlertEmail } from "@/lib/email";

/**
 * POST /api/transactions/sms — authenticated via API key (iPhone Shortcut).
 *
 * 1. Try user-specific templates first, then admin global templates.
 *    Auto-confirm when a match is found AND the account is already known.
 * 2. Otherwise parse heuristically (regex).
 * 3. If the regex parse has gaps, a local AI model (lib/ai-extract.ts) fills
 *    them. The Shortcut fires and forgets, so the extra model latency on this
 *    path is acceptable.
 * 4. If every field (account, date, type, amount, merchant) was extracted,
 *    the transaction is confirmed automatically; anything still missing is
 *    queued for review (sms_inbox).
 */
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? "";
  const apiKey = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!apiKey) {
    return NextResponse.json({ error: "Missing API key" }, { status: 401 });
  }

  const { data: user, error: userError } = await dbAdmin
    .from("users")
    .select("id, currency")
    .eq("api_key_hash", hashApiKey(apiKey))
    .single();
  if (userError || !user) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  // The currency to record when the message doesn't state one. Never a blanket
  // assumption about the figure: only the fallback for a message that gave no
  // token to read.
  const userCurrency: string = user.currency ?? "OMR";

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

  // ── 0. Transfer between the user's own accounts → record both sides ───────
  // Runs before templates so a learned template can't misread the transfer as
  // ordinary spending. Both rows are flagged is_transfer and excluded from
  // spending/income analytics and budgets.
  const transfer = parseSelfTransfer(message, receivedAt);
  if (transfer) {
    const txDate = new Date(transfer.transactionDate);
    txDate.setSeconds(0, 0);

    const { data: existingTransfer } = await dbAdmin
      .from("transactions")
      .select("id")
      .eq("user_id", user.id)
      .eq("account", transfer.fromAccount)
      .eq("amount", transfer.amount)
      .eq("type", "debit")
      .eq("is_transfer", true)
      .eq("transaction_date", txDate.toISOString())
      .maybeSingle();
    if (existingTransfer) {
      return NextResponse.json({ status: "duplicate", id: existingTransfer.id }, { status: 200 });
    }

    const { data: transferCat } = await dbAdmin
      .from("categories")
      .select("id")
      .eq("name", "Own Accounts")
      .or(`user_id.eq.${user.id},is_default.eq.true`)
      .limit(1)
      .maybeSingle();

    const base = {
      user_id: user.id,
      amount: transfer.amount,
      currency: transfer.currency ?? userCurrency,
      category_id: transferCat?.id ?? null,
      is_transfer: true,
      source: "sms",
      transaction_date: txDate.toISOString(),
    };
    const { data: pair, error: transferError } = await dbAdmin
      .from("transactions")
      .insert([
        {
          ...base,
          account: transfer.fromAccount,
          type: "debit",
          merchant: `Transfer to ${transfer.toAccount}`,
        },
        {
          ...base,
          account: transfer.toAccount,
          type: "credit",
          merchant: `Transfer from ${transfer.fromAccount}`,
        },
      ])
      .select("id");

    // Insert failure falls through to the review queue instead of dropping
    // the message. No recurring/budget side effects: transfers aren't spending.
    if (!transferError && pair) {
      return NextResponse.json(
        { status: "created", transfer: true, ids: pair.map((p) => p.id) },
        { status: 201 },
      );
    }
    console.error("Transfer insert error:", transferError);
  }

  // ── 1. Auto-confirm via saved templates (user-specific first, then global) ─
  {
    // Fetch accounts, user templates, and global templates in parallel.
    const [{ data: accs }, { data: userTemplates }, { data: globalTemplates }] = await Promise.all([
      dbAdmin.from("transactions").select("account").eq("user_id", user.id),
      (() => {
        let q = dbAdmin
          .from("sms_templates")
          .select("id, pattern, default_type, use_count")
          .eq("user_id", user.id);
        if (sender) q = q.eq("sender", sender);
        return q.order("use_count", { ascending: false });
      })(),
      (() => {
        let q = dbAdmin
          .from("sms_templates")
          .select("id, pattern, default_type, use_count")
          .is("user_id", null);
        if (sender) q = q.eq("sender", sender);
        return q.order("use_count", { ascending: false });
      })(),
    ]);

    const knownAccounts = new Set((accs ?? []).map((a) => a.account));
    // User templates have priority; global templates are the fallback.
    const templates = [...(userTemplates ?? []), ...(globalTemplates ?? [])];

    for (const t of templates) {
      const applied = applyTemplate(
        message,
        t.pattern,
        (t.default_type as "debit" | "credit") ?? "debit",
        receivedAt,
      );
      if (!applied) continue;
      // A new/unrecognized account goes to review once, not silently in.
      if (!knownAccounts.has(applied.account)) continue;

      const txDate = new Date(applied.date);
      txDate.setSeconds(0, 0);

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
          currency: applied.currency ?? userCurrency,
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

      // Fire-and-forget post-insert side effects
      detectRecurring(user.id, applied.merchant, applied.account, applied.amount, tx.id).catch(
        console.error,
      );
      if (applied.type === "debit" && categoryId) {
        checkBudgetAlert(user.id, categoryId, txDate.toISOString())
          .then((alert) => {
            if (alert?.email) {
              sendBudgetAlertEmail({
                to: alert.email,
                category: alert.category,
                pct: alert.pct,
                spent: alert.spent,
                limit: alert.limit,
                currency: alert.currency,
              }).catch(console.error);
            }
          })
          .catch(console.error);
      }

      return NextResponse.json({ status: "created", id: tx.id }, { status: 201 });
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

  // ── 3. Regex left gaps → let the local AI model fill only the holes ────────
  // Regex answers win on conflict (deterministic, tuned for Gulf bank formats);
  // the model is best-effort and a null result leaves the regex parse as-is.
  if (parsed.missingFields.length > 0) {
    const ai = await extractWithLocalModel(message);
    if (ai) {
      if (parsed.amount == null && ai.amount != null) parsed.amount = ai.amount;
      if (!parsed.merchant && ai.merchant) parsed.merchant = ai.merchant;
      if (!parsed.account && ai.account) parsed.account = ai.account;
      if (!parsed.type && ai.type) parsed.type = ai.type;

      parsed.missingFields = [];
      if (parsed.amount == null) parsed.missingFields.push("amount");
      if (!parsed.merchant) parsed.missingFields.push("merchant");
      if (!parsed.account) parsed.missingFields.push("account");
      if (!parsed.type) parsed.missingFields.push("type");
      parsed.confidence = parsed.missingFields.length === 0 ? "high" : "low";
    }
  }

  const categoryId = await resolveCategoryId(user.id, parsed.merchant);

  // ── 4. Every field extracted (account, date, type, amount, merchant) →
  // confirm automatically, no review needed. Same dedup key as the template
  // path; an insert failure falls through to the review queue.
  if (
    parsed.account &&
    parsed.amount != null &&
    parsed.merchant &&
    parsed.type &&
    parsed.transactionDate
  ) {
    const txDate = new Date(parsed.transactionDate);
    txDate.setSeconds(0, 0);

    const { data: existingTx } = await dbAdmin
      .from("transactions")
      .select("id")
      .eq("user_id", user.id)
      .eq("account", parsed.account)
      .eq("amount", parsed.amount)
      .eq("merchant", parsed.merchant)
      .eq("type", parsed.type)
      .eq("transaction_date", txDate.toISOString())
      .maybeSingle();
    if (existingTx) {
      return NextResponse.json({ status: "duplicate", id: existingTx.id }, { status: 200 });
    }

    const { data: tx, error: txError } = await dbAdmin
      .from("transactions")
      .insert({
        user_id: user.id,
        account: parsed.account,
        amount: parsed.amount,
        currency: parsed.currency ?? userCurrency,
        merchant: parsed.merchant,
        type: parsed.type,
        category_id: categoryId ?? null,
        source: "sms",
        transaction_date: txDate.toISOString(),
      })
      .select("id")
      .single();

    if (!txError && tx) {
      detectRecurring(user.id, parsed.merchant, parsed.account, parsed.amount, tx.id).catch(
        console.error,
      );
      if (parsed.type === "debit" && categoryId) {
        checkBudgetAlert(user.id, categoryId, txDate.toISOString())
          .then((alert) => {
            if (alert?.email) {
              sendBudgetAlertEmail({
                to: alert.email,
                category: alert.category,
                pct: alert.pct,
                spent: alert.spent,
                limit: alert.limit,
                currency: alert.currency,
              }).catch(console.error);
            }
          })
          .catch(console.error);
      }
      return NextResponse.json({ status: "created", id: tx.id }, { status: 201 });
    }
    console.error("SMS auto-confirm (full parse) insert error:", txError);
  }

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
    { status: 201 },
  );
}
