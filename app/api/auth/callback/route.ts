import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { generateApiKey } from "@/lib/api-key";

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

      if (!existing) {
        await dbAdmin.from("users").insert({
          id: data.user.id,
          email: data.user.email ?? null,
          phone: data.user.phone ?? null,
          name: (data.user.user_metadata?.full_name as string) ?? null,
          avatar_url: (data.user.user_metadata?.avatar_url as string) ?? null,
          api_key: generateApiKey(),
        });
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
