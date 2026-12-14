"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useTranslations } from "next-intl";
import { useCategoryName } from "@/lib/hooks/use-category-name";
import { formatCurrency } from "@/lib/currency";

type CategoryData = { name: string; icon: string; color: string; amount: number };

export function CategoryDonutChart({
  data,
  currency = "OMR",
}: {
  data: CategoryData[];
  currency?: string;
}) {
  const t = useTranslations("dashboard");
  // The slice names arrive as stored, so the nine seeded categories reach the
  // legend in English on an Arabic page. They are translated here for the same
  // reason the lists are: the row is shared by every account and can't be
  // renamed in the database.
  const catName = useCategoryName();

  if (!data.length) {
    return (
      <div className="flex items-center justify-center h-[200px] text-muted-foreground text-sm">
        {t("noSpendingData")}
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={80}
          paddingAngle={3}
          cornerRadius={6}
          dataKey="amount"
          stroke="var(--card)"
          strokeWidth={2}
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.color ?? "var(--chart-1)"} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: "var(--popover)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            fontSize: 12,
            color: "var(--popover-foreground)",
            boxShadow: "var(--shadow-lg)",
          }}
          formatter={(v, _, props) => {
            const p = (props as { payload?: CategoryData }).payload;
            // The shared formatter, so the tooltip shows a rial's three
            // decimals like every other figure instead of rounding to two.
            return [formatCurrency(Number(v), currency), `${p?.icon ?? ""} ${catName(p?.name)}`];
          }}
        />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 12, color: "var(--muted-foreground)" }}
          formatter={(value, entry) => {
            const payload = entry.payload as unknown as CategoryData;
            return `${payload?.icon ?? ""} ${catName(String(value))}`;
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
