/**
 * Resolve a category id for a merchant: a user-saved merchant rule ("always")
 * takes priority, otherwise fall back to keyword auto-categorization.
 *
 * Mirrors the logic already used in /api/transactions so SMS-sourced
 * transactions get categorized the same way. Pure helper — does not touch the
 * existing route.
 */
import { dbAdmin } from "@/lib/db";
import { categorize } from "@/lib/categorize";

export async function resolveCategoryId(
  userId: string,
  merchant: string | null,
): Promise<string | null> {
  if (!merchant) return null;

  const { data: rule } = await dbAdmin
    .from("merchant_rules")
    .select("category_id")
    .eq("user_id", userId)
    .eq("merchant", merchant)
    .maybeSingle();

  if (rule?.category_id) return rule.category_id;

  const categoryName = categorize(merchant);
  // Match only global default categories by name. User categories use custom
  // names and won't collide with the standard set seeded in the DB.
  const { data: matched } = await dbAdmin
    .from("categories")
    .select("id")
    .eq("name", categoryName)
    .eq("is_default", true)
    .limit(1)
    .maybeSingle();

  return matched?.id ?? null;
}
