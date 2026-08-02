import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { generateApiKey, hashApiKey } from "@/lib/api-key";

export async function POST() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: existing } = await dbAdmin
    .from("users")
    .select("id")
    .eq("id", user.id)
    .single();

  const response = NextResponse.json({ ok: true, created: !existing });

  if (!existing) {
    const plainKey = generateApiKey();
    await dbAdmin.from("users").insert({
      id: user.id,
      // "" would collide on the unique email/phone indexes — coerce to null.
      email: user.email || null,
      phone: user.phone || null,
      name: (user.user_metadata?.full_name as string) ?? (user.user_metadata?.name as string) ?? null,
      avatar_url: (user.user_metadata?.avatar_url as string) ?? null,
      api_key_hash: hashApiKey(plainKey),
    });
    await dbAdmin.from("notification_preferences").insert({ user_id: user.id });
    response.cookies.set("__haser_init_key", plainKey, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60,
      path: "/",
    });
  }

  return response;
}
