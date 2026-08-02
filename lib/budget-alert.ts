import { dbAdmin } from "@/lib/db";

export interface AlertResult {
  category: string;
  pct: number;
  spent: number;
  limit: number;
  email: string | null;
  currency: string;
}

/**
 * Checks whether spending for this category has crossed the user's alert
 * threshold in the month that contains txDate. Records the alert in
 * budget_alerts (deduped per user × category × month) and returns the data
 * needed to send an email. Returns null if no alert is warranted.
 */
export async function checkBudgetAlert(
  userId: string,
  categoryId: string | null,
  txDate: string,
): Promise<AlertResult | null> {
  if (!categoryId) return null;

  const [{ data: prefs }, { data: budget }] = await Promise.all([
    dbAdmin
      .from("notification_preferences")
      .select("budget_alert_pct")
      .eq("user_id", userId)
      .maybeSingle(),
    dbAdmin
      .from("budgets")
      .select("amount")
      .eq("user_id", userId)
      .eq("category_id", categoryId)
      .maybeSingle(),
  ]);

  if (!budget) return null;

  const alertPct = prefs?.budget_alert_pct ?? 80;
  const budgetLimit = Number(budget.amount);

  const date = new Date(txDate);
  const monthStart = new Date(date.getFullYear(), date.getMonth(), 1).toISOString();
  const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

  const { data: txns } = await dbAdmin
    .from("transactions")
    .select("amount")
    .eq("user_id", userId)
    .eq("category_id", categoryId)
    .eq("type", "debit")
    .eq("is_transfer", false)
    .gte("transaction_date", monthStart);

  const spent = (txns ?? []).reduce((sum, t) => sum + Number(t.amount), 0);
  const pct = Math.round((spent / budgetLimit) * 100);

  if (pct < alertPct) return null;

  // Only alert once per category per month
  const { data: existing } = await dbAdmin
    .from("budget_alerts")
    .select("id")
    .eq("user_id", userId)
    .eq("category_id", categoryId)
    .eq("month", monthKey)
    .maybeSingle();
  if (existing) return null;

  const [{ data: cat }, { data: user }] = await Promise.all([
    dbAdmin.from("categories").select("name").eq("id", categoryId).single(),
    dbAdmin.from("users").select("email, currency").eq("id", userId).single(),
  ]);

  await dbAdmin.from("budget_alerts").insert({
    user_id: userId,
    category_id: categoryId,
    month: monthKey,
    pct,
  });

  return {
    category: cat?.name ?? "Unknown",
    pct,
    spent,
    limit: budgetLimit,
    email: user?.email ?? null,
    currency: user?.currency ?? "OMR",
  };
}
