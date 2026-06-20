import { NextRequest, NextResponse } from "next/server";
import { dbAdmin } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = 30;
  const offset = (page - 1) * limit;

  const { data, count } = await dbAdmin
    .from("sms_inbox")
    .select("id, sender, confidence, missing_fields, created_at, user_id", { count: "exact" })
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  // Anonymize: replace user_id with a masked email for context
  const userIds = [...new Set((data ?? []).map((r) => r.user_id))];
  const { data: users } = await dbAdmin
    .from("users")
    .select("id, email")
    .in("id", userIds);

  const emailMap = Object.fromEntries((users ?? []).map((u) => [
    u.id,
    u.email ? u.email.slice(0, 3) + "***@" + u.email.split("@")[1] : "unknown",
  ]));

  const rows = (data ?? []).map(({ user_id, ...rest }) => ({
    ...rest,
    user_hint: emailMap[user_id] ?? "unknown",
  }));

  return NextResponse.json({ data: rows, total: count ?? 0, page, limit });
}
