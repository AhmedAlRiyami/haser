"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

type CategoryData = { name: string; icon: string; color: string; amount: number };

export function CategoryDonutChart({ data }: { data: CategoryData[] }) {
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
          paddingAngle={2}
          dataKey="amount"
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.color ?? "#6366F1"} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{ background: "#111111", border: "1px solid #1F1F1F", borderRadius: 6, fontSize: 12 }}
          formatter={(v, _, props) => {
            const p = (props as { payload?: CategoryData }).payload;
            return [Number(v).toLocaleString("en-GB", { style: "currency", currency: "SAR" }), `${p?.icon ?? ""} ${p?.name ?? ""}`];
          }}
        />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 12, color: "#888888" }}
          formatter={(value, entry) => {
            const payload = entry.payload as unknown as CategoryData;
            return `${payload?.icon ?? ""} ${value}`;
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
