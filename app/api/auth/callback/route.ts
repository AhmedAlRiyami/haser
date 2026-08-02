import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { generateApiKey, hashApiKey } from "@/lib/api-key";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const { data: existing } = await dbAdmin
        .from("users")
        .select("id")
        .eq("id", data.user.id)
        .single();

      // First sign-in ever (fresh Google account or just-confirmed email) goes
      // through onboarding; explicit destinations like /auth/reset are kept.
      const destination = !existing && next === "/dashboard" ? "/onboarding" : next;
      const response = NextResponse.redirect(`${origin}${destination}`);

      if (!existing) {
        const plainKey = generateApiKey();
        await dbAdmin.from("users").insert({
          id: data.user.id,
          // "" would collide on the unique email/phone indexes — coerce to null.
          email: data.user.email || null,
          phone: data.user.phone || null,
          name: (data.user.user_metadata?.full_name as string) ?? null,
          avatar_url: (data.user.user_metadata?.avatar_url as string) ?? null,
          api_key_hash: hashApiKey(plainKey),
        });
        await dbAdmin.from("notification_preferences").insert({ user_id: data.user.id });
        // Key shown once during onboarding — cleared after first read.
        response.cookies.set("__haser_init_key", plainKey, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 60 * 60, // 1 hour
          path: "/",
        });
      }

      return response;
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
