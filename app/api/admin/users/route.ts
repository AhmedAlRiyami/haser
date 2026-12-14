import { NextRequest, NextResponse } from "next/server";
import { dbAdmin } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = 20;
  const offset = (page - 1) * limit;

  const { data: users, count } = await dbAdmin
    .from("users")
    .select("id, email, name, avatar_url, currency, is_admin, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (!users) return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });

  // Enrich each user with transaction count, last tx date, inbox queue count
  const enriched = await Promise.all(
    users.map(async (u) => {
      const [{ count: txCount }, { data: lastTx }, { count: inboxCount }] = await Promise.all([
        dbAdmin
          .from("transactions")
          .select("*", { count: "exact", head: true })
          .eq("user_id", u.id),
        dbAdmin
          .from("transactions")
          .select("transaction_date")
          .eq("user_id", u.id)
          .order("transaction_date", { ascending: false })
          .limit(1),
        dbAdmin
          .from("sms_inbox")
          .select("*", { count: "exact", head: true })
          .eq("user_id", u.id)
          .eq("status", "pending"),
      ]);
      return {
        ...u,
        transaction_count: txCount ?? 0,
        last_transaction_date: lastTx?.[0]?.transaction_date ?? null,
        inbox_pending: inboxCount ?? 0,
      };
    }),
  );

  return NextResponse.json({ data: enriched, total: count ?? 0, page, limit });
}
