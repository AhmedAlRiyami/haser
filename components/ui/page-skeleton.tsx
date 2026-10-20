import { Skeleton } from "@/components/ui/skeleton";

/**
 * Shown by the route segments' loading.tsx while a navigation resolves.
 *
 * The point is that a tab click paints something immediately instead of
 * leaving the previous page on screen with no acknowledgement. Shapes match
 * the real page roughly, so the swap does not jump: a title, then either
 * stat tiles, rows, or cards.
 */
export function PageSkeleton({
  variant = "rows",
  rows = 6,
}: {
  variant?: "rows" | "stats" | "cards";
  rows?: number;
}) {
  return (
    <div className="p-4 md:p-8" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading</span>

      <Skeleton className="h-8 w-40 rounded-lg" />

      {variant === "stats" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      )}

      {variant === "cards" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {Array.from({ length: rows }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      )}

      <div className="mt-6 space-y-2.5">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-14 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
