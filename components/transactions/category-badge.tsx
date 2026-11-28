"use client";

import type { Category } from "@/lib/db";
import { useTranslations } from "next-intl";
import { useCategoryName } from "@/lib/hooks/use-category-name";

const FALLBACK_COLOR = "#888888";

export function CategoryBadge({ category }: { category?: Category | null }) {
  const t = useTranslations("defaultCategories");
  // The badge prints a stored category name, so the nine seeded ones need the
  // same display-time translation the lists and the donut legend use. Every
  // page that renders a badge is already a client component.
  const catName = useCategoryName();

  const name = category?.name ? catName(category.name) : t("uncategorized");
  const color = category?.color ?? FALLBACK_COLOR;
  const icon = category?.icon ?? "📦";

  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium"
      style={{ backgroundColor: color + "22", color }}
    >
      <span>{icon}</span>
      {name}
    </span>
  );
}
