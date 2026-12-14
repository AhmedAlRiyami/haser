import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { z } from "zod";

const manualSchema = z.object({
  merchant: z.string().min(1),
  amount: z.number().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  type: z.enum(["debit", "credit"]),
  account: z.string().default("manual"),
  category_id: z.string().uuid().nullable().optional(),
  note: z.string().nullable().optional(),
  currency: z
    .string()
    .regex(/^[A-Za-z]{3}$/)
    .optional(),
});

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = manualSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 },
    );
  }

  const { merchant, amount, date, type, account, category_id, note } = parsed.data;

  // Omitted → the account holder's own currency (the column's old behaviour).
  let currency = parsed.data.currency?.toUpperCase();
  if (!currency) {
    const { data: profile } = await dbAdmin
      .from("users")
      .select("currency")
      .eq("id", user.id)
      .maybeSingle();
    currency = profile?.currency ?? "OMR";
  }

  const { data, error } = await dbAdmin
    .from("transactions")
    .insert({
      user_id: user.id,
      account,
      amount,
      currency,
      merchant,
      type,
      category_id: category_id ?? null,
      source: "manual",
      note: note ?? null,
      transaction_date: new Date(date).toISOString(),
    })
    .select("*, category:categories(*)")
    .single();

  if (error) {
    console.error("Manual insert error:", error);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
