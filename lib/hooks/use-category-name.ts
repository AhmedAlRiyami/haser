"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";

/**
 * Display name for a category.
 *
 * The nine seeded categories are stored under their English names, the same
 * row serving every account, so they cannot be translated in the database
 * without picking one language for everyone. They are translated here, at the
 * point of display, keyed by that stored name.
 *
 * A name that isn't one of the nine is the account holder's own wording
 * ("Jamiyah", "MAJLIS Muqazah") and passes through untouched — translating it
 * would be rewriting what they typed.
 */
const SEEDED: Record<string, string> = {
  "Bills": "bills",
  "Car Fuel": "carFuel",
  "Entertainment": "entertainment",
  "Food": "food",
  "Healthcare": "healthcare",
  "Other": "other",
  "Own Accounts": "ownAccounts",
  "Salary": "salary",
  "Shopping": "shopping",
};

export function useCategoryName() {
  const t = useTranslations("defaultCategories");
  return useCallback(
    (name: string | null | undefined): string => {
      if (!name) return "";
      const key = SEEDED[name];
      return key ? t(key) : name;
    },
    [t]
  );
}
