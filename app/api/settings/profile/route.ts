import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { CURRENCIES } from "@/lib/currency";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1).max(80).optional(),
  currency: z
    .string()
    .refine((c) => CURRENCIES.some((x) => x.code === c))
    .optional(),
});

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data } = await dbAdmin.from("users").select("name, currency").eq("id", user.id).single();

  return NextResponse.json({ name: data?.name ?? null, currency: data?.currency ?? "OMR" });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 422 });

  const updates: Record<string, string> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.currency !== undefined) updates.currency = parsed.data.currency;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  await dbAdmin.from("users").update(updates).eq("id", user.id);
  return NextResponse.json({ ok: true });
}
