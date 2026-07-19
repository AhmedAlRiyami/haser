import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { z } from "zod";

const patchSchema = z.object({
  category_id: z.string().uuid().nullable().optional(),
  note: z.string().nullable().optional(),
  amount: z.number().positive().optional(),
  type: z.enum(["debit", "credit"]).optional(),
  // When true, save a permanent merchant→category rule and retag all
  // existing transactions from the same merchant.
  apply_to_merchant: z.boolean().optional(),
});

async function getAuthUser(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 422 });
  }

  const { apply_to_merchant, ...updateFields } = parsed.data;

  const { data, error } = await dbAdmin
    .from("transactions")
    .update(updateFields)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*, category:categories(*)")
    .single();

  if (error) return NextResponse.json({ error: "Not found or update failed" }, { status: 404 });

  // "Always for this merchant": persist a rule and retag existing transactions.
  if (apply_to_merchant && "category_id" in updateFields) {
    const merchant = data.merchant as string;
    const categoryId = updateFields.category_id ?? null;

    if (categoryId) {
      await dbAdmin
        .from("merchant_rules")
        .upsert(
          { user_id: user.id, merchant, category_id: categoryId },
          { onConflict: "user_id,merchant" }
        );
    } else {
      // Clearing the category removes any existing rule.
      await dbAdmin
        .from("merchant_rules")
        .delete()
        .eq("user_id", user.id)
        .eq("merchant", merchant);
    }

    await dbAdmin
      .from("transactions")
      .update({ category_id: categoryId })
      .eq("user_id", user.id)
      .eq("merchant", merchant);
  }

  return NextResponse.json(data);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { error } = await dbAdmin
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  return new NextResponse(null, { status: 204 });
}
