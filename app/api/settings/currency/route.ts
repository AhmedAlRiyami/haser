import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { CURRENCIES } from "@/lib/currency";
import { z } from "zod";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data } = await dbAdmin.from("users").select("currency").eq("id", user.id).single();
  return NextResponse.json({ currency: data?.currency ?? "OMR" });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const parsed = z
    .object({ currency: z.string().refine((c) => CURRENCIES.some((x) => x.code === c)) })
    .safeParse(body);

  if (!parsed.success) return NextResponse.json({ error: "Invalid currency" }, { status: 422 });

  await dbAdmin.from("users").update({ currency: parsed.data.currency }).eq("id", user.id);
  return NextResponse.json({ currency: parsed.data.currency });
}
