import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { generateApiKey, hashApiKey } from "@/lib/api-key";

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const plainKey = generateApiKey();

  const { data: updated, error } = await dbAdmin
    .from("users")
    .update({ api_key_hash: hashApiKey(plainKey) })
    .eq("id", user.id)
    .select("id");

  if (error) {
    console.error("Regenerate key: update failed for user", user.id, error);
    return NextResponse.json({ error: "Failed to regenerate key" }, { status: 500 });
  }

  // No row to update — the user authenticated without ever being provisioned
  // (e.g. their confirmation-link callback failed in another browser). Create
  // the row now so the returned key works instead of hashing into nothing.
  if (!updated || updated.length === 0) {
    const { error: insertError } = await dbAdmin.from("users").insert({
      id: user.id,
      // "" would collide on the unique email/phone indexes — coerce to null.
      email: user.email || null,
      phone: user.phone || null,
      name:
        (user.user_metadata?.full_name as string) ?? (user.user_metadata?.name as string) ?? null,
      avatar_url: (user.user_metadata?.avatar_url as string) ?? null,
      api_key_hash: hashApiKey(plainKey),
    });
    if (insertError) {
      console.error("Regenerate key: provisioning insert failed for user", user.id, insertError);
      return NextResponse.json({ error: "Failed to regenerate key" }, { status: 500 });
    }
    await dbAdmin.from("notification_preferences").insert({ user_id: user.id });
  }

  // Return the plaintext key once — it is never stored in the DB.
  return NextResponse.json({ api_key: plainKey });
}
