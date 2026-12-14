import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const rawYear = parseInt(searchParams.get("year") ?? "");
  const rawMonth = parseInt(searchParams.get("month") ?? "");
  const year = rawYear >= 2000 && rawYear <= 2100 ? rawYear : now.getFullYear();
  const month = rawMonth >= 1 && rawMonth <= 12 ? rawMonth : now.getMonth() + 1;

  const from = new Date(year, month - 1, 1).toISOString();
  const to = new Date(year, month, 0, 23, 59, 59).toISOString();

  const { data: transactions } = await dbAdmin
    .from("transactions")
    .select(
      "amount, type, category_id, transaction_date, is_transfer, category:categories(id, name, icon, color)",
    )
    .eq("user_id", user.id)
    .gte("transaction_date", from)
    .lte("transaction_date", to)
    .order("transaction_date");

  if (!transactions) return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });

  // Totals
  let totalSpent = 0;
  let totalIncome = 0;
  const categoryTotals: Record<
    string,
    { name: string; icon: string; color: string; amount: number }
  > = {};
  const dailySpend: Record<string, number> = {};

  for (const tx of transactions) {
    // Transfers between the user's own accounts are neither spending nor income.
    if (tx.is_transfer) continue;
    const amt = Number(tx.amount);
    if (tx.type === "debit") {
      totalSpent += amt;

      const day = tx.transaction_date.slice(0, 10);
      dailySpend[day] = (dailySpend[day] ?? 0) + amt;

      if (tx.category_id) {
        const cat = tx.category as unknown as {
          id: string;
          name: string;
          icon: string;
          color: string;
        } | null;
        if (cat) {
          if (!categoryTotals[cat.id]) {
            categoryTotals[cat.id] = {
              name: cat.name,
              icon: cat.icon ?? "📦",
              color: cat.color ?? "#888",
              amount: 0,
            };
          }
          categoryTotals[cat.id].amount += amt;
        }
      }
    } else {
      totalIncome += amt;
    }
  }

  // Build daily array for the full month
  const daysInMonth = new Date(year, month, 0).getDate();
  const dailyArray = Array.from({ length: daysInMonth }, (_, i) => {
    const day = String(i + 1).padStart(2, "0");
    const key = `${year}-${String(month).padStart(2, "0")}-${day}`;
    return { day: i + 1, amount: dailySpend[key] ?? 0 };
  });

  const categories = Object.values(categoryTotals).sort((a, b) => b.amount - a.amount);
  const biggestCategory = categories[0] ?? null;

  // Budgets for the month
  const { data: budgets } = await dbAdmin
    .from("budgets")
    .select("*, category:categories(id, name, icon, color)")
    .eq("user_id", user.id);

  const budgetProgress = (budgets ?? []).map((b) => {
    const cat = b.category as { id: string; name: string; icon: string; color: string } | null;
    const spent = cat ? (categoryTotals[cat.id]?.amount ?? 0) : 0;
    return {
      id: b.id,
      category: cat,
      limit: Number(b.amount),
      spent,
      pct: Math.round((spent / Number(b.amount)) * 100),
    };
  });

  return NextResponse.json({
    year,
    month,
    totalSpent,
    totalIncome,
    transactionCount: transactions.length,
    biggestCategory,
    categories,
    dailyArray,
    budgetProgress,
  });
}
