import type { Category } from "@/lib/db";

const FALLBACK_COLOR = "#888888";

export function CategoryBadge({ category }: { category?: Category | null }) {
  const name = category?.name ?? "Uncategorized";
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
