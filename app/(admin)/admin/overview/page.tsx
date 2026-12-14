"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, ArrowUpRight, Zap, Clock, TrendingDown } from "lucide-react";

type Stats = {
  users: { total: number; newThisWeek: number; newThisMonth: number };
  transactions: { total: number; volume: number };
  sms: { total: number; autoConfirmed: number; autoConfirmRate: number };
  inboxPending: number;
  topMerchants: { merchant: string; total: number }[];
};

function StatCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
          {icon}
        </span>
      </div>
      <p className="text-2xl font-mono font-semibold text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

export default function OverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((d) => {
        setStats(d);
        setLoading(false);
      });
  }, []);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl text-foreground">Overview</h1>
        <p className="text-sm text-muted-foreground mt-1">Platform-wide metrics across all users</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl bg-muted" />
          ))}
        </div>
      ) : !stats ? (
        <p className="text-sm text-muted-foreground">Failed to load stats.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard
              label="Total users"
              value={stats.users.total}
              sub={`+${stats.users.newThisWeek} this week · +${stats.users.newThisMonth} this month`}
              icon={<Users className="h-4 w-4" />}
            />
            <StatCard
              label="Transactions"
              value={stats.transactions.total.toLocaleString()}
              sub={`${stats.transactions.volume.toLocaleString("en", { maximumFractionDigits: 3 })} OMR total volume`}
              icon={<TrendingDown className="h-4 w-4" />}
            />
            <StatCard
              label="SMS auto-confirm rate"
              value={`${stats.sms.autoConfirmRate}%`}
              sub={`${stats.sms.autoConfirmed} of ${stats.sms.total} SMS messages`}
              icon={<Zap className="h-4 w-4" />}
            />
            <StatCard
              label="Inbox queue"
              value={stats.inboxPending}
              sub="messages pending review"
              icon={<Clock className="h-4 w-4" />}
            />
          </div>

          {/* Top merchants */}
          <div className="rounded-2xl border border-border bg-card">
            <div className="px-4 py-3 border-b border-border">
              <p className="text-sm font-medium text-foreground">Top 10 merchants by spend</p>
            </div>
            <div className="divide-y divide-border">
              {stats.topMerchants.map((m, i) => (
                <div key={m.merchant} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-5 text-right">{i + 1}</span>
                    <span className="text-sm text-foreground font-medium">{m.merchant}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-mono text-muted-foreground">
                    {m.total.toLocaleString("en", { maximumFractionDigits: 2 })}
                    <ArrowUpRight className="h-3.5 w-3.5 text-amber-500" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
