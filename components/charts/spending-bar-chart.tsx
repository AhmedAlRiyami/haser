"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

type DayData = { day: number; amount: number };

export function SpendingBarChart({ data }: { data: DayData[] }) {
  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={data} margin={{ top: 4, right: 0, left: -20, bottom: 0 }} barSize={6}>
        <XAxis
          dataKey="day"
          tick={{ fill: "#888888", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          interval={4}
        />
        <YAxis tick={{ fill: "#888888", fontSize: 11 }} tickLine={false} axisLine={false} width={48} />
        <Tooltip
          cursor={{ fill: "#1F1F1F" }}
          contentStyle={{ background: "#111111", border: "1px solid #1F1F1F", borderRadius: 6, fontSize: 12 }}
          labelStyle={{ color: "#888888" }}
          formatter={(v) => [Number(v).toLocaleString("en-SA", { style: "currency", currency: "SAR" }), "Spent"]}
          labelFormatter={(l) => `Day ${l}`}
        />
        <Bar dataKey="amount" radius={[3, 3, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill="#6366F1" fillOpacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
