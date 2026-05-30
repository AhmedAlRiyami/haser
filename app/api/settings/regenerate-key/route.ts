import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { generateApiKey } from "@/lib/api-key";

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const newKey = generateApiKey();

  const { error } = await dbAdmin
    .from("users")
    .update({ api_key: newKey })
    .eq("id", user.id);

  if (error) return NextResponse.json({ error: "Failed to regenerate key" }, { status: 500 });

  return NextResponse.json({ api_key: newKey });
}
