import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { z } from "zod";

const budgetSchema = z.object({
  category_id: z.string().uuid(),
  amount: z.number().positive(),
});

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await dbAdmin
    .from("budgets")
    .select("*, category:categories(*)")
    .eq("user_id", user.id)
    .order("created_at");

  if (error) return NextResponse.json({ error: "Failed to fetch budgets" }, { status: 500 });
  return NextResponse.json(data);
}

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

  const parsed = budgetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 },
    );
  }

  const { category_id, amount } = parsed.data;

  // Upsert — one budget per user/category
  const { data, error } = await dbAdmin
    .from("budgets")
    .upsert({ user_id: user.id, category_id, amount }, { onConflict: "user_id,category_id" })
    .select("*, category:categories(*)")
    .single();

  if (error) return NextResponse.json({ error: "Failed to save budget" }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
