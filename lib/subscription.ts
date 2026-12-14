import { dbAdmin } from "@/lib/db";

export const TIER_LIMITS = {
  free: {
    transactions_per_month: 100,
    sms_per_month: 50,
    export: false,
    budget_alerts: false,
    recurring_detection: false,
  },
  pro: {
    transactions_per_month: null as null, // unlimited
    sms_per_month: null as null,
    export: true,
    budget_alerts: true,
    recurring_detection: true,
  },
} as const;

export type Plan = keyof typeof TIER_LIMITS;

export async function getUserPlan(userId: string): Promise<{
  plan: Plan;
  status: string;
  currentPeriodEnd: Date | null;
  stripeCustomerId: string | null;
}> {
  const { data: sub } = await dbAdmin
    .from("subscriptions")
    .select("plan, status, current_period_end, stripe_customer_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (!sub || sub.status !== "active" || sub.plan !== "pro") {
    return {
      plan: "free",
      status: "active",
      currentPeriodEnd: null,
      stripeCustomerId: sub?.stripe_customer_id ?? null,
    };
  }

  return {
    plan: "pro",
    status: sub.status,
    currentPeriodEnd: sub.current_period_end ? new Date(sub.current_period_end) : null,
    stripeCustomerId: sub.stripe_customer_id ?? null,
  };
}

export async function isPro(userId: string): Promise<boolean> {
  const { plan } = await getUserPlan(userId);
  return plan === "pro";
}
