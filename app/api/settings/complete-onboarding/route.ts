import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbAdmin.from("users").update({ onboarding_completed: true }).eq("id", user.id);
  return NextResponse.json({ ok: true });
}
