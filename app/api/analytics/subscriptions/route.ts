import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";

export async function GET(_request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: txns } = await dbAdmin
    .from("transactions")
    .select("merchant, account, amount, transaction_date, category:categories(name, icon, color)")
    .eq("user_id", user.id)
    .eq("type", "debit")
    .eq("is_recurring", true)
    .order("transaction_date", { ascending: false });

  if (!txns) return NextResponse.json({ subscriptions: [], totalMonthly: 0 });

  // Group by merchant+account — most recent charge is the estimated monthly cost
  const groups = new Map<
    string,
    {
      merchant: string;
      account: string;
      lastAmount: number;
      lastDate: string;
      count: number;
      category: { name: string; icon: string; color: string } | null;
    }
  >();

  for (const t of txns) {
    const key = `${t.merchant}|${t.account}`;
    if (!groups.has(key)) {
      groups.set(key, {
        merchant: t.merchant,
        account: t.account,
        lastAmount: Number(t.amount),
        lastDate: t.transaction_date,
        count: 1,
        category: t.category as unknown as { name: string; icon: string; color: string } | null,
      });
    } else {
      groups.get(key)!.count++;
    }
  }

  const subscriptions = Array.from(groups.values()).sort((a, b) => b.lastAmount - a.lastAmount);
  const totalMonthly = subscriptions.reduce((s, sub) => s + sub.lastAmount, 0);

  return NextResponse.json({ subscriptions, totalMonthly });
}
