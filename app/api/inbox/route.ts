import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";

/**
 * GET /api/inbox — authenticated via session cookie.
 * Returns the user's pending SMS review items (newest first).
 */
export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
