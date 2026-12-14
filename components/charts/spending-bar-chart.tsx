"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

type DayData = { day: number; amount: number };

export function SpendingBarChart({
  data,
  currency = "OMR",
}: {
  data: DayData[];
  currency?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={data} margin={{ top: 4, right: 0, left: -20, bottom: 0 }} barSize={7}>
        <XAxis
          dataKey="day"
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          interval={4}
        />
        <YAxis
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={48}
        />
        <Tooltip
          cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          contentStyle={{
            background: "var(--popover)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            fontSize: 12,
            color: "var(--popover-foreground)",
            boxShadow: "var(--shadow-lg)",
          }}
          labelStyle={{ color: "var(--muted-foreground)" }}
          formatter={(v) => [
            Number(v).toLocaleString("en-GB", { style: "currency", currency }),
            "Spent",
          ]}
          labelFormatter={(l) => `Day ${l}`}
        />
        <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill="var(--chart-1)" fillOpacity={0.9} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
