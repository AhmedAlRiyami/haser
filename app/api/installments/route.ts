import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1).max(80),
  total_amount: z.number().positive(),
  already_paid: z.number().min(0).default(0),
  category_id: z.string().uuid().nullable().optional(),
});

// GET /api/installments — list with computed progress
export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: installments, error } = await dbAdmin
    .from("installments")
    .select("*, category:categories(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });

  // Compute progress: already_paid + sum of debit transactions in linked
  // category since start_date.
  const withProgress = await Promise.all(
    (installments ?? []).map(async (inst) => {
      let trackedFromTx = 0;
      if (inst.category_id) {
        const { data: txns } = await dbAdmin
          .from("transactions")
          .select("amount")
          .eq("user_id", user.id)
          .eq("category_id", inst.category_id)
          .eq("type", "debit")
          .gte("transaction_date", inst.start_date);

        trackedFromTx = (txns ?? []).reduce((sum, t) => sum + Number(t.amount), 0);
      }

      const totalPaid = Number(inst.already_paid) + trackedFromTx;
      const remaining = Math.max(0, Number(inst.total_amount) - totalPaid);
      const pct = Math.min(100, (totalPaid / Number(inst.total_amount)) * 100);

      return {
        ...inst,
        tracked_from_tx: trackedFromTx,
        total_paid: totalPaid,
        remaining,
        pct,
      };
    }),
  );

  return NextResponse.json(withProgress);
}

// POST /api/installments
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

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 },
    );
  }

  if (parsed.data.already_paid > parsed.data.total_amount) {
    return NextResponse.json({ error: "Already paid cannot exceed total" }, { status: 422 });
  }

  const { data, error } = await dbAdmin
    .from("installments")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      total_amount: parsed.data.total_amount,
      already_paid: parsed.data.already_paid,
      category_id: parsed.data.category_id ?? null,
    })
    .select("*, category:categories(*)")
    .single();

  if (error) return NextResponse.json({ error: "Failed to create" }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
