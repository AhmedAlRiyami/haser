import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

// GET /api/settings/initial-key
// Reads the one-time plaintext API key set in the cookie during account
// creation, then immediately clears it. Returns 404 if the cookie is absent
// (user already retrieved it or it expired).
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const key = request.cookies.get("__haser_init_key")?.value;
  if (!key) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const response = NextResponse.json({ api_key: key });
  response.cookies.set("__haser_init_key", "", { maxAge: 0, path: "/" });
  return response;
}
