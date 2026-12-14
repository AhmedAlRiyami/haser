import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";

/**
 * GET /api/inbox — authenticated via session cookie.
 * Returns the user's pending SMS review items (newest first).
 */
export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // `?countOnly=1` — the navbar badge wants a number, not every pending row
  // with its joined category. Asked on every navigation, so it stays cheap.
  if (new URL(request.url).searchParams.get("countOnly")) {
    const { count, error: countError } = await dbAdmin
      .from("sms_inbox")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "pending");

    if (countError) {
      console.error("Inbox count error:", countError);
      return NextResponse.json({ error: "Failed to load inbox" }, { status: 500 });
    }
    return NextResponse.json({ count: count ?? 0 });
  }

  const { data, error } = await dbAdmin
    .from("sms_inbox")
    .select("*, category:categories(*)")
    .eq("user_id", user.id)
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Inbox list error:", error);
    return NextResponse.json({ error: "Failed to load inbox" }, { status: 500 });
  }

  return NextResponse.json({ data: data ?? [], count: data?.length ?? 0 });
}
