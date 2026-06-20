import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { NextResponse } from "next/server";

type AdminResult =
  | { userId: string; error?: never }
  | { userId?: never; error: NextResponse };

/** Use in every /api/admin/* route handler. Returns userId or an error response. */
export async function requireAdmin(): Promise<AdminResult> {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const { data } = await dbAdmin
    .from("users")
    .select("is_admin")
    .eq("id", user.id)
    .single();

  if (!data?.is_admin) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { userId: user.id };
}
