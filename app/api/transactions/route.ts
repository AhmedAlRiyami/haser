import { NextRequest, NextResponse } from "next/server";
import { dbAdmin } from "@/lib/db";
import { transactionIntakeSchema } from "@/lib/schemas";
import { categorize } from "@/lib/categorize";
import { createServerSupabaseClient } from "@/lib/supabase-server";

// POST /api/transactions — authenticated via API key (iPhone Shortcut)
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? "";
  const apiKey = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!apiKey) {
    return NextResponse.json({ error: "Missing API key" }, { status: 401 });
  }

  // Look up user by api_key using service role (bypasses RLS)
  const { data: user, error: userError } = await dbAdmin
    .from("users")
    .select("id")
    .eq("api_key", apiKey)
    .single();

  if (userError || !user) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  const contentType = request.headers.get("content-type") ?? "";

  let body: unknown;

  if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
    }

    const raw = formData.get("postTransactionReq");

    if (typeof raw === "string" && raw.trim().startsWith("{")) {
      // postTransactionReq contains a raw JSON string — parse it
      try {
        body = JSON.parse(raw);
      } catch {
        return NextResponse.json({ error: "Invalid JSON in postTransactionReq" }, { status: 400 });
      }
    } else {
      // Individual form fields: account, amount, date, merchant, type
      const amountRaw = formData.get("amount");
      body = {
        account:  formData.get("account"),
        amount:   amountRaw !== null ? Number(amountRaw) : undefined,
        date:     formData.get("date") || null,
        merchant: formData.get("merchant"),
        type:     formData.get("type"),
      };
    }
  } else {
    // JSON body: { postTransactionReq: "<json string>" } or flat { account, amount, ... }
    let outer: unknown;
    try {
      outer = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    if (
      outer !== null &&
      typeof outer === "object" &&
      "postTransactionReq" in (outer as object) &&
      typeof (outer as Record<string, unknown>).postTransactionReq === "string"
    ) {
      try {
        body = JSON.parse((outer as Record<string, string>).postTransactionReq);
      } catch {
        return NextResponse.json({ error: "Invalid JSON in postTransactionReq" }, { status: 400 });
      }
    } else {
      body = outer;
    }
  }

  const parsed = transactionIntakeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const { account, amount, date, merchant, type } = parsed.data;

  const parsedDate = date ? new Date(date) : new Date();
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

  // Auto-categorize: find matching category for this user (custom or default)
  const categoryName = categorize(merchant);
  const { data: category } = await dbAdmin
    .from("categories")
    .select("id")
    .eq("name", categoryName)
    .or(`user_id.eq.${user.id},is_default.eq.true`)
    .limit(1)
    .single();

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

  // Check budget alerts after debit transactions
  let budgetAlert: { category: string; pct: number } | null = null;
  if (type === "debit" && category?.id) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const [{ data: budget }, { data: spentResult }] = await Promise.all([
      dbAdmin.from("budgets").select("amount").eq("user_id", user.id).eq("category_id", category.id).single(),
      dbAdmin.from("transactions").select("amount").eq("user_id", user.id).eq("category_id", category.id).eq("type", "debit").gte("transaction_date", monthStart),
    ]);

    if (budget && spentResult) {
      const spent = spentResult.reduce((sum, t) => sum + Number(t.amount), 0);
      const pct = (spent / Number(budget.amount)) * 100;
      if (pct >= 80) {
        const { data: cat } = await dbAdmin.from("categories").select("name").eq("id", category.id).single();
        budgetAlert = { category: cat?.name ?? "Unknown", pct: Math.round(pct) };
      }
    }
  }

  return NextResponse.json({ ...transaction, budgetAlert }, { status: 201 });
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

  const offset = (page - 1) * limit;

  let query = dbAdmin
    .from("transactions")
    .select("*, category:categories(*)", { count: "exact" })
    .eq("user_id", user.id)
    .order("transaction_date", { ascending: false })
    .range(offset, offset + limit - 1);

  if (categoryId) query = query.eq("category_id", categoryId);
  if (type) query = query.eq("type", type);
  if (from) query = query.gte("transaction_date", from);
  if (to) query = query.lte("transaction_date", to);
  if (search) query = query.ilike("merchant", `%${search}%`);
  if (account) query = query.eq("account", account);

  const { data, error, count } = await query;

  if (error) {
    return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 });
  }

  return NextResponse.json({ data, total: count, page, limit });
}
