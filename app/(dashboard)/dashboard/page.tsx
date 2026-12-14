"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { SpendingBarChart } from "@/components/charts/spending-bar-chart";
import { CategoryDonutChart } from "@/components/charts/category-donut-chart";
import { BudgetProgress } from "@/components/transactions/budget-progress";
import { CategoryBadge } from "@/components/transactions/category-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp, Hash, RefreshCw } from "lucide-react";
import type { Transaction } from "@/lib/db";
import { useLocale, useTranslations } from "next-intl";
import { useCategoryName } from "@/lib/hooks/use-category-name";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { useCurrency } from "@/lib/hooks/use-currency";

type Subscription = {
  merchant: string;
  account: string;
  lastAmount: number;
  lastDate: string;
  count: number;
  category: { name: string; icon: string; color: string } | null;
};

type Summary = {
  year: number;
  month: number;
  totalSpent: number;
  totalIncome: number;
  transactionCount: number;
  biggestCategory: { name: string; icon: string; amount: number } | null;
  categories: { name: string; icon: string; color: string; amount: number }[];
  dailyArray: { day: number; amount: number }[];
  budgetProgress: {
    id: string;
    category: { id: string; name: string; icon: string; color: string } | null;
    limit: number;
    spent: number;
    pct: number;
  }[];
};

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export default function DashboardPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [recentTx, setRecentTx] = useState<Transaction[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [totalMonthly, setTotalMonthly] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [summaryRes, txRes, subRes] = await Promise.all([
      fetch(`/api/analytics/summary?year=${year}&month=${month}`).then((r) => r.json()),
      fetch("/api/transactions?page=1&limit=10").then((r) => r.json()),
      fetch("/api/analytics/subscriptions").then((r) => r.json()),
    ]);
    setSummary(summaryRes);
    setRecentTx(txRes.data ?? []);
    setSubscriptions(subRes.subscriptions ?? []);
    setTotalMonthly(subRes.totalMonthly ?? 0);
    setLoading(false);
  }, [year, month]);

  useEffect(() => {
    load();
  }, [load]);

  function prevMonth() {
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else setMonth((m) => m - 1);
  }
  function nextMonth() {
    const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;
    if (isCurrentMonth) return;
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else setMonth((m) => m + 1);
  }

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;
  const { fmt, fmtTx, currency } = useCurrency();
  const t = useTranslations("dashboard");
  const catName = useCategoryName();
  const locale = useLocale();

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Month selector */}
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl text-foreground">{t("title")}</h1>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium text-foreground w-20 text-center">
            {MONTH_NAMES[month - 1]} {year}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={nextMonth}
            disabled={isCurrentMonth}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : !summary ? (
        <p className="text-muted-foreground text-sm">{t("loadFailed")}</p>
      ) : summary.transactionCount === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SummaryCard
              label={t("totalSpent")}
              value={fmt(summary.totalSpent, { decimals: 2 })}
              amount={summary.totalSpent}
              prefix={currency}
              decimals={2}
              icon={<TrendingDown className="h-4 w-4 text-destructive" />}
            />
            <SummaryCard
              label={t("totalIncome")}
              value={fmt(summary.totalIncome, { decimals: 2 })}
              amount={summary.totalIncome}
              prefix={currency}
              decimals={2}
              icon={<TrendingUp className="h-4 w-4 text-success" />}
            />
            <SummaryCard
              label={t("transactions")}
              value={String(summary.transactionCount)}
              amount={summary.transactionCount}
              icon={<Hash className="h-4 w-4 text-muted-foreground" />}
              sub={
                summary.biggestCategory
                  ? `${t("topCategory")}${summary.biggestCategory.icon} ${catName(summary.biggestCategory.name)}`
                  : undefined
              }
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-border bg-card shadow-soft p-4">
              <p className="text-sm font-medium text-foreground mb-3">{t("dailySpending")}</p>
              <SpendingBarChart data={summary.dailyArray} currency={currency} />
            </div>
            <div className="rounded-2xl border border-border bg-card shadow-soft p-4">
              <p className="text-sm font-medium text-foreground mb-3">{t("byCategory")}</p>
              <CategoryDonutChart data={summary.categories} currency={currency} />
            </div>
          </div>

          {/* Budget progress */}
          {summary.budgetProgress.length > 0 && (
            <div className="rounded-2xl border border-border bg-card shadow-soft p-4 space-y-4">
              <p className="text-sm font-medium text-foreground">{t("budgetProgress")}</p>
              <div className="space-y-4">
                {summary.budgetProgress.map((b) => (
                  <div key={b.id} className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-foreground">
                      <span>{b.category?.icon}</span>
                      <span>{catName(b.category?.name)}</span>
                    </div>
                    <BudgetProgress spent={b.spent} limit={b.limit} currency={currency} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Subscriptions / recurring */}
          {subscriptions.length > 0 && (
            <div className="rounded-2xl border border-border bg-card shadow-soft p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-foreground">{t("recurringCharges")}</p>
                <span className="text-xs text-muted-foreground font-mono">
                  {fmt(totalMonthly, { decimals: 2 })} {t("perMonth")}
                </span>
              </div>
              <div className="divide-y divide-border">
                {subscriptions.slice(0, 5).map((s) => (
                  <div
                    key={`${s.merchant}|${s.account}`}
                    className="flex items-center justify-between py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base leading-none shrink-0">
                        {s.category?.icon ?? "🔄"}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{s.merchant}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.count}
                          {t("timesDetected")}
                          {new Date(s.lastDate).toLocaleDateString(locale, {
                            month: "short",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ms-3">
                      <RefreshCw className="h-3 w-3 text-muted-foreground opacity-50" />
                      <span className="font-mono text-sm text-foreground">
                        {fmt(s.lastAmount, { decimals: 2 })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              {subscriptions.length > 5 && (
                <p className="text-xs text-muted-foreground text-center pt-1">
                  +{subscriptions.length - 5} more ·{" "}
                  <Link
                    href="/transactions?recurring=true"
                    className="text-accent-strong hover:underline"
                  >
                    {t("viewAll")}
                  </Link>
                </p>
              )}
            </div>
          )}

          {/* Recent transactions */}
          <div className="rounded-2xl border border-border bg-card shadow-soft">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <p className="text-sm font-medium text-foreground">{t("recentTransactions")}</p>
              <Link href="/transactions" className="text-xs text-accent-strong hover:underline">
                {t("viewAll")}
              </Link>
            </div>
            {recentTx.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground text-center">
                {t("noTransactionsThisMonth")}
              </p>
            ) : (
              <div className="divide-y divide-border">
                {recentTx.map((tx) => (
                  <Link
                    key={tx.id}
                    href={`/transactions/${tx.id}`}
                    className="flex items-center justify-between px-4 py-3 hover:bg-secondary/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-lg leading-none shrink-0">
                        {(tx.category as { icon?: string } | null)?.icon ?? "📦"}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate max-w-[180px]">
                          {tx.merchant}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(tx.transaction_date).toLocaleDateString("en-GB", {
                            month: "short",
                            day: "numeric",
                          })}
                          {" · "}
                          <CategoryBadge category={tx.category} />
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-sm font-medium ${tx.type === "credit" ? "text-success" : "text-foreground"}`}
                    >
                      {tx.type === "credit" ? "+" : "-"}
                      {fmtTx(Number(tx.amount), tx.currency)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  amount,
  prefix,
  decimals = 0,
  icon,
  sub,
}: {
  label: string;
  /** Pre-formatted fallback, used when there is no numeric amount to count. */
  value: string;
  /** When given, the figure counts up to this instead of appearing at once. */
  amount?: number;
  prefix?: string;
  decimals?: number;
  icon: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card shadow-soft p-5 space-y-2 hover:shadow-card transition-shadow">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary">
          {icon}
        </span>
      </div>
      <p className="tabular text-2xl font-mono font-semibold text-foreground tracking-tight">
        {typeof amount === "number" ? (
          <>
            {prefix ? `${prefix} ` : null}
            <AnimatedNumber
              value={amount}
              minimumFractionDigits={decimals}
              maximumFractionDigits={decimals}
            />
          </>
        ) : (
          value
        )}
      </p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function EmptyState() {
  const t = useTranslations("dashboard");
  return (
    <div className="rounded-2xl border border-border bg-card shadow-soft p-12 text-center space-y-3">
      <p className="text-foreground font-medium">{t("noTransactions")}</p>
      <p className="text-sm text-muted-foreground max-w-sm mx-auto">{t("noTransactionsSub")}</p>
      <div className="flex items-center justify-center gap-3 pt-2">
        <Link href="/settings/api">
          <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
            {t("getApiKey")}
          </Button>
        </Link>
        <Link href="/transactions/new">
          <Button size="sm" variant="outline" className="border-border">
            {t("addManually")}
          </Button>
        </Link>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 rounded-lg bg-muted" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Skeleton className="h-48 rounded-lg bg-muted" />
        <Skeleton className="h-48 rounded-lg bg-muted" />
      </div>
      <Skeleton className="h-48 rounded-lg bg-muted" />
    </div>
  );
}
