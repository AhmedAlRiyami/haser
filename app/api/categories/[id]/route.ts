import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";

// DELETE /api/categories/[id] — delete a category and reassign transactions to "Other"
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  // Find the category
  const { data: category } = await dbAdmin
    .from("categories")
    .select("id, name, is_default, user_id")
    .eq("id", id)
    .single();

  if (!category) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  // Don't allow deleting the "Other" fallback category
  if (category.name === "Other" && category.is_default) {
    return NextResponse.json({ error: "Cannot delete the default 'Other' category" }, { status: 400 });
  }

  // Find the "Other" category to reassign transactions
  const { data: otherCat } = await dbAdmin
    .from("categories")
    .select("id")
    .eq("name", "Other")
    .eq("is_default", true)
    .single();

  const otherCatId = otherCat?.id ?? null;

  // Reassign all user transactions from this category to "Other"
  await dbAdmin
    .from("transactions")
    .update({ category_id: otherCatId })
    .eq("user_id", user.id)
    .eq("category_id", id);

  // Delete any merchant rules pointing to this category
  await dbAdmin
    .from("merchant_rules")
    .delete()
    .eq("user_id", user.id)
    .eq("category_id", id);

  // Delete any budget for this category
  await dbAdmin
    .from("budgets")
    .delete()
    .eq("user_id", user.id)
    .eq("category_id", id);

  // Delete the category itself
  // For default categories: we allow any user to "hide" them by deleting,
  // but they're shared — so for defaults, we only remove if user owns it.
  // Default categories (user_id IS NULL) can't be deleted by regular users.
  if (category.is_default && !category.user_id) {
    return NextResponse.json({ error: "Cannot delete a default category" }, { status: 400 });
  }

  const { error } = await dbAdmin
    .from("categories")
    .delete()
    .eq("id", id);

  if (error) return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  return new NextResponse(null, { status: 204 });
}
