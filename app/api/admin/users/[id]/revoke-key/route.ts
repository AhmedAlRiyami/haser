import { NextRequest, NextResponse } from "next/server";
import { dbAdmin } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { generateApiKey, hashApiKey } from "@/lib/api-key";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;

  const { data: target } = await dbAdmin.from("users").select("id").eq("id", id).single();
  if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const plainKey = generateApiKey();
  const { error } = await dbAdmin
    .from("users")
    .update({ api_key_hash: hashApiKey(plainKey) })
    .eq("id", id);

  if (error) return NextResponse.json({ error: "Failed to revoke key" }, { status: 500 });

  return NextResponse.json({ ok: true });
}
