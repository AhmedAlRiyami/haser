import { NextRequest, NextResponse } from "next/server";
import { dbAdmin } from "@/lib/db";
import { hashApiKey } from "@/lib/api-key";
import { transactionIntakeSchema } from "@/lib/schemas";
import { categorize } from "@/lib/categorize";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { resolveIntakeDate } from "@/lib/transaction-date";
import { detectRecurring } from "@/lib/recurring";
import { checkBudgetAlert } from "@/lib/budget-alert";
import { sendBudgetAlertEmail } from "@/lib/email";

// POST /api/transactions — authenticated via API key (iPhone Shortcut)
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? "";
  const apiKey = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!apiKey) {
    return NextResponse.json({ error: "Missing API key" }, { status: 401 });
  }

  const { data: user, error: userError } = await dbAdmin
    .from("users")
    .select("id")
    .eq("api_key_hash", hashApiKey(apiKey))
    .single();

  if (userError || !user) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = transactionIntakeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const { account, amount, date, merchant, type } = parsed.data;

  // A date-only value gets the current time-of-day, so same-day transactions
  // sort by when they were added.
  const parsedDate = date ? resolveIntakeDate(date) : new Date();
  if (isNaN(parsedDate.getTime())) {
    return NextResponse.json({ error: "Invalid date" }, { status: 422 });
  }
  // Truncate to the minute — duplicate detection works within the same minute
  parsedDate.setSeconds(0, 0);

  // Duplicate check — same user, account, amount, merchant, type and exact timestamp
  const { data: existing } = await dbAdmin
    .from("transactions")
    .select("id")
    .eq("user_id", user.id)
    .eq("account", account)
    .eq("amount", amount)
    .eq("merchant", merchant)
    .eq("type", type)
    .eq("transaction_date", parsedDate.toISOString())
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "Duplicate transaction", id: existing.id },
      { status: 409 }
    );
  }

  // Categorize: a user-saved merchant rule ("always") takes priority,
  // otherwise fall back to keyword auto-categorization.
  let category: { id: string } | null = null;

  const { data: rule } = await dbAdmin
    .from("merchant_rules")
    .select("category_id")
    .eq("user_id", user.id)
    .eq("merchant", merchant)
    .maybeSingle();

  if (rule?.category_id) {
    category = { id: rule.category_id };
  } else {
    const categoryName = categorize(merchant);
    const { data: matched } = await dbAdmin
      .from("categories")
      .select("id")
      .eq("name", categoryName)
      .or(`user_id.eq.${user.id},is_default.eq.true`)
      .limit(1)
      .single();
    category = matched ?? null;
  }

  const { data: transaction, error: insertError } = await dbAdmin
    .from("transactions")
    .insert({
      user_id: user.id,
      account,
      amount,
      merchant,
      type,
      category_id: category?.id ?? null,
      source: "api",
      transaction_date: parsedDate.toISOString(),
    })
    .select("*, category:categories(*)")
    .single();

  if (insertError) {
    console.error("Transaction insert error:", insertError);
    return NextResponse.json({ error: "Failed to save transaction" }, { status: 500 });
  }

  // Fire-and-forget post-insert side effects
  if (type === "debit") {
    detectRecurring(user.id, merchant, account, amount, transaction.id).catch(console.error);

    if (category?.id) {
      checkBudgetAlert(user.id, category.id, parsedDate.toISOString())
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

  return NextResponse.json(transaction, { status: 201 });
}

// GET /api/transactions — authenticated via session cookie
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1") || 1);
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20") || 20));
  const categoryId = searchParams.get("category_id");
  const rawType = searchParams.get("type");
  const type = rawType === "debit" || rawType === "credit" ? rawType : null;
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const search = searchParams.get("search");
  const account = searchParams.get("account");
  const recurring = searchParams.get("recurring");

  const offset = (page - 1) * limit;

  let query = dbAdmin
    .from("transactions")
    .select("*, category:categories(*)", { count: "exact" })
    .eq("user_id", user.id)
    // transaction_date = parsed day + intake time, so this sorts same-day rows
    // by arrival; created_at breaks same-minute ties (seconds are truncated).
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (categoryId) query = query.eq("category_id", categoryId);
  if (type) query = query.eq("type", type);
  if (from) query = query.gte("transaction_date", from);
  if (to) query = query.lte("transaction_date", to);
  if (search) query = query.ilike("merchant", `%${search}%`);
  if (account) query = query.eq("account", account);
  if (recurring === "true") query = query.eq("is_recurring", true);

  const { data, error, count } = await query;

  if (error) {
    return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 });
  }

  return NextResponse.json({ data, total: count, page, limit });
}
