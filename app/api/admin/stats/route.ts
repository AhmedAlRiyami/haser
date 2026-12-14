import { NextResponse } from "next/server";
import { dbAdmin } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [
    { count: totalUsers },
    { count: newUsersWeek },
    { count: newUsersMonth },
    { count: totalTransactions },
    { data: volumeData },
    { count: smsTotal },
    { count: smsAutoConfirmed },
    { count: inboxPending },
    { data: topMerchants },
  ] = await Promise.all([
    dbAdmin.from("users").select("*", { count: "exact", head: true }),
    dbAdmin
      .from("users")
      .select("*", { count: "exact", head: true })
      .gte("created_at", startOfWeek),
    dbAdmin
      .from("users")
      .select("*", { count: "exact", head: true })
      .gte("created_at", startOfMonth),
    dbAdmin.from("transactions").select("*", { count: "exact", head: true }),
    dbAdmin.from("transactions").select("amount").eq("type", "debit"),
    dbAdmin.from("sms_inbox").select("*", { count: "exact", head: true }),
    dbAdmin.from("transactions").select("*", { count: "exact", head: true }).eq("source", "sms"),
    dbAdmin.from("sms_inbox").select("*", { count: "exact", head: true }).eq("status", "pending"),
    dbAdmin.from("transactions").select("merchant, amount").eq("type", "debit"),
  ]);

  const totalVolume = (volumeData ?? []).reduce((sum, t) => sum + Number(t.amount), 0);

  // Aggregate top merchants
  const merchantMap: Record<string, number> = {};
  for (const t of topMerchants ?? []) {
    merchantMap[t.merchant] = (merchantMap[t.merchant] ?? 0) + Number(t.amount);
  }
  const top10Merchants = Object.entries(merchantMap)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([merchant, total]) => ({ merchant, total }));

  const autoConfirmRate =
    (smsTotal ?? 0) > 0 ? Math.round(((smsAutoConfirmed ?? 0) / (smsTotal ?? 1)) * 100) : 0;

  return NextResponse.json({
    users: {
      total: totalUsers ?? 0,
      newThisWeek: newUsersWeek ?? 0,
      newThisMonth: newUsersMonth ?? 0,
    },
    transactions: { total: totalTransactions ?? 0, volume: totalVolume },
    sms: { total: smsTotal ?? 0, autoConfirmed: smsAutoConfirmed ?? 0, autoConfirmRate },
    inboxPending: inboxPending ?? 0,
    topMerchants: top10Merchants,
  });
}
