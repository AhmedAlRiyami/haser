"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

type CategoryData = { name: string; icon: string; color: string; amount: number };

export function CategoryDonutChart({ data, currency = "OMR" }: { data: CategoryData[]; currency?: string }) {
  if (!data.length) {
    return (
      <div className="flex items-center justify-center h-[200px] text-muted-foreground text-sm">
        No spending data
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
          contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12, color: "var(--popover-foreground)", boxShadow: "var(--shadow-lg)" }}
          formatter={(v, _, props) => {
            const p = (props as { payload?: CategoryData }).payload;
            return [Number(v).toLocaleString("en-GB", { style: "currency", currency }), `${p?.icon ?? ""} ${p?.name ?? ""}`];
          }}
        />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 12, color: "var(--muted-foreground)" }}
          formatter={(value, entry) => {
            const payload = entry.payload as unknown as CategoryData;
            return `${payload?.icon ?? ""} ${value}`;
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
