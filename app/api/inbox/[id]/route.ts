import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { resolveCategoryId } from "@/lib/resolve-category";
import { resolveIntakeDate } from "@/lib/transaction-date";
import { deriveTemplate } from "@/lib/sms-template";
import { detectCurrency } from "@/lib/sms-parse";
import { detectRecurring } from "@/lib/recurring";
import { checkBudgetAlert } from "@/lib/budget-alert";
import { sendBudgetAlertEmail } from "@/lib/email";
import { z } from "zod";

// Approve payload — the (possibly user-corrected) fields from the review screen.
const approveSchema = z.object({
  account: z.string().min(1),
  amount: z.number().positive(),
  merchant: z.string().min(1),
  type: z.enum(["debit", "credit"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$/),
  category_id: z.string().uuid().nullable().optional(),
  // ISO code the reviewer confirmed. Omitted → the user's own currency, which
  // is what every row recorded before the parser learned to read the token.
  currency: z
    .string()
    .regex(/^[A-Za-z]{3}$/)
    .optional(),
});

async function getAuthUser(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** PATCH /api/inbox/[id] — approve a queued SMS, creating a real transaction. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = approveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 },
    );
  }

  // The item must exist, belong to the user, and still be pending.
  const { data: item } = await dbAdmin
    .from("sms_inbox")
    .select("id, status, raw_message, sender")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (item.status !== "pending") {
    return NextResponse.json({ error: "Already processed" }, { status: 409 });
  }

  const { account, amount, merchant, type, date, category_id } = parsed.data;

  // A foreign-currency charge keeps the currency the bank quoted. The queued
  // row holds no currency of its own — the raw message is still here until
  // this approval purges it, so read the token straight from it. Only when
  // the message named none does the account holder's own currency apply.
  let currency =
    parsed.data.currency?.toUpperCase() ??
    (item.raw_message ? (detectCurrency(item.raw_message) ?? undefined) : undefined);
  if (!currency) {
    const { data: profile } = await dbAdmin
      .from("users")
      .select("currency")
      .eq("id", user.id)
      .maybeSingle();
    currency = profile?.currency ?? "OMR";
  }

  // If the reviewer didn't override the category, resolve it from the merchant.
  const categoryId =
    category_id !== undefined ? category_id : await resolveCategoryId(user.id, merchant);

  // A date-only value gets the current time-of-day, so same-day transactions
  // sort by when they were added.
  const txDate = resolveIntakeDate(date);
  txDate.setSeconds(0, 0);

  // Don't create a duplicate: if a matching transaction already exists (same
  // account, amount, merchant, type within the minute), reuse it instead of
  // inserting a second one. Same dedup key as the auto-confirm path.
  const { data: existingTx } = await dbAdmin
    .from("transactions")
    .select("*, category:categories(*)")
    .eq("user_id", user.id)
    .eq("account", account)
    .eq("amount", amount)
    .eq("merchant", merchant)
    .eq("type", type)
    .eq("transaction_date", txDate.toISOString())
    .maybeSingle();

  let transaction = existingTx;
  if (!transaction) {
    const { data: inserted, error: insertError } = await dbAdmin
      .from("transactions")
      .insert({
        user_id: user.id,
        account,
        amount,
        currency,
        merchant,
        type,
        category_id: categoryId ?? null,
        source: "sms",
        transaction_date: txDate.toISOString(),
      })
      .select("*, category:categories(*)")
      .single();

    if (insertError || !inserted) {
      console.error("Approve insert error:", insertError);
      return NextResponse.json({ error: "Failed to create transaction" }, { status: 500 });
    }
    transaction = inserted;
  }

  // Fire-and-forget post-insert side effects for newly created transactions
  if (!existingTx && type === "debit") {
    detectRecurring(user.id, merchant, account, amount, transaction.id).catch(console.error);
    const effectiveCategoryId = category_id !== undefined ? category_id : categoryId;
    if (effectiveCategoryId) {
      checkBudgetAlert(user.id, effectiveCategoryId, txDate.toISOString())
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
  }

  // Learn a template from this approval (before purging the text) so future
  // messages of the same format from this sender auto-confirm. Keyed by sender
  // and a signature of the pattern, so each distinct format is saved once.
  if (item.raw_message) {
    const tmpl = deriveTemplate(item.raw_message, { amount, merchant, account, type });
    if (tmpl) {
      // Explicit check-then-insert (errors are logged, not swallowed). Each
      // distinct format is stored once per (user, sender, signature).
      const senderKey = item.sender ?? "";
      const { data: existing } = await dbAdmin
        .from("sms_templates")
        .select("id")
        .eq("user_id", user.id)
        .eq("sender", senderKey)
        .eq("signature", tmpl.signature)
        .maybeSingle();
      if (!existing) {
        const { error: tmplError } = await dbAdmin.from("sms_templates").insert({
          user_id: user.id,
          sender: senderKey,
          signature: tmpl.signature,
          pattern: tmpl.pattern,
          default_type: tmpl.default_type,
        });
        if (tmplError) console.error("SMS template save error:", tmplError);
      }
    } else {
      console.warn("SMS template not derived for inbox item", id);
    }
  }

  // Purge the raw SMS now that it's been used — the transaction holds
  // everything we need from here on.
  await dbAdmin
    .from("sms_inbox")
    .update({ status: "approved", transaction_id: transaction.id, raw_message: null })
    .eq("id", id);

  return NextResponse.json(
    { ...transaction, duplicate: !!existingTx },
    { status: existingTx ? 200 : 201 },
  );
}

/** DELETE /api/inbox/[id] — discard a queued SMS without creating anything. */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { error } = await dbAdmin
    .from("sms_inbox")
    .update({ status: "discarded", raw_message: null })
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("status", "pending");

  if (error) {
    console.error("Discard error:", error);
    return NextResponse.json({ error: "Failed to discard" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
