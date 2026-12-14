"use client";

import { useTranslations } from "next-intl";
import { formatCurrency } from "@/lib/currency";

type Props = {
  spent: number;
  limit: number;
  currency?: string;
};

export function BudgetProgress({ spent, limit, currency = "OMR" }: Props) {
  const t = useTranslations("budgets");
  const pct = Math.min((spent / limit) * 100, 100);
  const barColor = pct >= 100 ? "bg-destructive" : pct >= 80 ? "bg-warning" : "bg-primary";

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>
          {/* Each amount is its own bidi isolate: "OMR 51.000" reads left to
              right, and without <bdi> the surrounding Arabic drags the code
              past the figure ("51.000 OMR من OMR 50.000"). */}
          <bdi>{formatCurrency(spent, currency)}</bdi>{" "}
          <span className="text-muted-foreground/60">
            {t("spentOf")} <bdi>{formatCurrency(limit, currency)}</bdi>
          </span>
        </span>
        <span className={pct >= 80 ? "text-warning" : ""}>{Math.round(pct)}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
