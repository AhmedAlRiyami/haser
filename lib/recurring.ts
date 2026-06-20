import { createHash } from "crypto";
import { dbAdmin } from "@/lib/db";

/**
 * After inserting a transaction, check whether it's part of a recurring pattern.
 * Criteria: 2+ prior months with same merchant+account and amount within ±10%.
 * When detected, flags all matching rows (including past ones) as recurring
 * and assigns a shared group key for grouping in the UI.
 */
export async function detectRecurring(
  userId: string,
  merchant: string,
  account: string,
  amount: number,
  newTxId: string,
): Promise<void> {
  const { data: similar } = await dbAdmin
    .from("transactions")
    .select("id, transaction_date")
    .eq("user_id", userId)
    .eq("merchant", merchant)
    .eq("account", account)
    .eq("type", "debit")
    .gte("amount", amount * 0.9)
    .lte("amount", amount * 1.1)
    .neq("id", newTxId)
    .order("transaction_date", { ascending: false })
    .limit(12);

  if (!similar || similar.length < 2) return;

  const months = new Set(
    similar.map((t) => {
      const d = new Date(t.transaction_date);
      return `${d.getFullYear()}-${d.getMonth()}`;
    }),
  );
  if (months.size < 2) return;

  const groupKey = createHash("sha256")
    .update(`${userId}|${merchant}|${account}`)
    .digest("hex")
    .slice(0, 16);

  await dbAdmin
    .from("transactions")
    .update({ is_recurring: true, recurring_group_key: groupKey })
    .in("id", [...similar.map((t) => t.id), newTxId]);
}
