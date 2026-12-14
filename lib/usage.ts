import { dbAdmin } from "@/lib/db";
import { TIER_LIMITS, type Plan } from "@/lib/subscription";

export type UsageType = "transaction" | "sms";

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Checks the user's plan limit, then increments the usage counter if allowed.
 * Returns whether the action is allowed and the plan so callers can gate Pro features.
 * Automatically resets counters when the calendar month changes.
 */
export async function checkAndIncrementUsage(
  userId: string,
  type: UsageType,
): Promise<{ allowed: boolean; count: number; limit: number | null; plan: Plan }> {
  const month = currentMonth();
  const field = type === "transaction" ? "transaction_count" : "sms_count";

  // Fetch plan and current usage in parallel
  const [{ data: sub }, { data: usageRow }] = await Promise.all([
    dbAdmin.from("subscriptions").select("plan, status").eq("user_id", userId).maybeSingle(),
    dbAdmin
      .from("usage")
      .select("month, transaction_count, sms_count")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  const plan: Plan = sub?.status === "active" && sub?.plan === "pro" ? "pro" : "free";
  const limits = TIER_LIMITS[plan];
  const limit = type === "transaction" ? limits.transactions_per_month : limits.sms_per_month;

  const isCurrentMonth = usageRow?.month === month;
  const currentCount = isCurrentMonth
    ? ((usageRow as Record<string, number> | null)?.[field] ?? 0)
    : 0;

  // Check limit (null = unlimited / Pro)
  if (limit !== null && currentCount >= limit) {
    return { allowed: false, count: currentCount, limit, plan };
  }

  // Increment
  const newCount = currentCount + 1;
  if (!isCurrentMonth || !usageRow) {
    await dbAdmin.from("usage").upsert(
      {
        user_id: userId,
        month,
        transaction_count: type === "transaction" ? 1 : 0,
        sms_count: type === "sms" ? 1 : 0,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
  } else {
    await dbAdmin
      .from("usage")
      .update({ [field]: newCount, updated_at: new Date().toISOString() })
      .eq("user_id", userId);
  }

  return { allowed: true, count: newCount, limit, plan };
}

export async function getUsage(userId: string): Promise<{
  month: string;
  transaction_count: number;
  sms_count: number;
}> {
  const month = currentMonth();
  const { data } = await dbAdmin
    .from("usage")
    .select("month, transaction_count, sms_count")
    .eq("user_id", userId)
    .maybeSingle();

  if (!data || data.month !== month) {
    return { month, transaction_count: 0, sms_count: 0 };
  }

  return {
    month: data.month,
    transaction_count: data.transaction_count ?? 0,
    sms_count: data.sms_count ?? 0,
  };
}
