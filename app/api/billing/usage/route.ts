import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { getUsage } from "@/lib/usage";
import { getUserPlan, TIER_LIMITS } from "@/lib/subscription";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [usage, { plan, status, currentPeriodEnd }] = await Promise.all([
    getUsage(user.id),
    getUserPlan(user.id),
  ]);

  const limits = TIER_LIMITS[plan];

  return NextResponse.json({
    plan,
    status,
    currentPeriodEnd: currentPeriodEnd?.toISOString() ?? null,
    usage: {
      transactions: { count: usage.transaction_count, limit: limits.transactions_per_month },
      sms: { count: usage.sms_count, limit: limits.sms_per_month },
    },
    features: {
      export: limits.export,
      budget_alerts: limits.budget_alerts,
      recurring_detection: limits.recurring_detection,
    },
  });
}
