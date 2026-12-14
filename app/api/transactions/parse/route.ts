import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { parseSms } from "@/lib/sms-parse";
import { applyTemplate } from "@/lib/sms-template";
import { resolveCategoryId } from "@/lib/resolve-category";

/**
 * POST /api/transactions/parse — read a pasted bank SMS and hand back the
 * fields, without recording anything.
 *
 * Same extraction the Shortcut path uses, in the same order (learned templates
 * first, then the heuristic parser), so a message pasted by hand lands on the
 * same values the automatic path would have produced. Nothing is written: the
 * caller drops the fields into the manual form, the user edits what's wrong,
 * and the ordinary save creates the transaction.
 *
 * One deliberate difference from /api/transactions/sms: the local AI fallback
 * (lib/ai-extract.ts) is skipped. It can take tens of seconds on a cold model
 * load, which is fine for a fire-and-forget webhook and useless to someone
 * watching a form. Whatever the regex can't find is simply left blank for the
 * user — who is already looking at the message.
 */
export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = (body as { message?: unknown })?.message;
  const message = typeof raw === "string" ? raw.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "Missing 'message'" }, { status: 422 });
  }
  if (message.length > 2000) {
    return NextResponse.json({ error: "Message too long" }, { status: 422 });
  }

  // ── 1. Learned templates (the user's own first, then the global library) ──
  const [{ data: userTemplates }, { data: globalTemplates }] = await Promise.all([
    dbAdmin
      .from("sms_templates")
      .select("id, pattern, default_type, use_count")
      .eq("user_id", user.id)
      .order("use_count", { ascending: false }),
    dbAdmin
      .from("sms_templates")
      .select("id, pattern, default_type, use_count")
      .is("user_id", null)
      .order("use_count", { ascending: false }),
  ]);

  for (const tmpl of [...(userTemplates ?? []), ...(globalTemplates ?? [])]) {
    const applied = applyTemplate(
      message,
      tmpl.pattern,
      (tmpl.default_type as "debit" | "credit") ?? "debit",
      null,
    );
    if (!applied) continue;

    return NextResponse.json({
      source: "template",
      account: applied.account,
      amount: applied.amount,
      currency: applied.currency,
      merchant: applied.merchant,
      type: applied.type,
      date: applied.date.slice(0, 10),
      category_id: await resolveCategoryId(user.id, applied.merchant),
      missingFields: [],
    });
  }

  // ── 2. Heuristic parse — fields it couldn't resolve come back null ────────
  const parsed = parseSms(message, null);

  return NextResponse.json({
    source: "heuristic",
    account: parsed.account,
    amount: parsed.amount,
    currency: parsed.currency,
    merchant: parsed.merchant,
    type: parsed.type,
    date: parsed.transactionDate ? parsed.transactionDate.slice(0, 10) : null,
    category_id: await resolveCategoryId(user.id, parsed.merchant),
    missingFields: parsed.missingFields,
  });
}
