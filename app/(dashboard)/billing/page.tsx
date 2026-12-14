"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, Zap, Lock, Crown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

type BillingData = {
  plan: "free" | "pro";
  status: string;
  currentPeriodEnd: string | null;
  usage: {
    transactions: { count: number; limit: number | null };
    sms: { count: number; limit: number | null };
  };
  features: {
    export: boolean;
    budget_alerts: boolean;
    recurring_detection: boolean;
  };
};

// Keys, not sentences: the list is rendered inside the component, where a
// translator is in scope. A module constant is evaluated once at import and
// could not follow the chosen language.
const PRO_FEATURES = [
  "proUnlimitedTx",
  "proUnlimitedSms",
  "proExport",
  "proBudgetAlerts",
  "proRecurring",
] as const;

const FREE_LIMITS = [
  "freeTx",
  "freeSms",
  "freeNoExport",
  "freeNoBudgetAlerts",
  "freeNoRecurring",
] as const;

function UsageBar({ count, limit, label }: { count: number; limit: number | null; label: string }) {
  const pct = limit === null ? 0 : Math.min(100, Math.round((count / limit) * 100));
  const isWarning = limit !== null && pct >= 80;
  const isOver = limit !== null && count >= limit;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        {/* "0 / 100" is two number runs either side of a neutral slash, so on
            an RTL page the algorithm swaps them and the bar reads "100 / 0" —
            the count used out of nothing. The isolate keeps the pair in the
            order written. */}
        <bdi
          className={`font-mono font-medium ${isOver ? "text-destructive" : isWarning ? "text-amber-500" : "text-foreground"}`}
        >
          {count}
          {limit !== null ? ` / ${limit}` : " / ∞"}
        </bdi>
      </div>
      {limit !== null && (
        <div className="h-2 rounded-full bg-secondary overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${isOver ? "bg-destructive" : isWarning ? "bg-amber-500" : "bg-primary"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}

export default function BillingPage() {
  const t = useTranslations("billing");
  const locale = useLocale();
  const [data, setData] = useState<BillingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);
  const [managing, setManaging] = useState(false);
  const searchParams = useSearchParams();

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/billing/usage");
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (searchParams.get("success") === "1") {
      toast.success(t("welcomePro"));
    }
  }, [searchParams]);

  async function upgrade() {
    setUpgrading(true);
    const res = await fetch("/api/billing/checkout", { method: "POST" });
    const json = await res.json();
    if (json.url) {
      window.location.href = json.url;
    } else {
      toast.error(json.error ?? t("checkoutFailed"));
      setUpgrading(false);
    }
  }

  async function manageSubscription() {
    setManaging(true);
    const res = await fetch("/api/billing/portal", { method: "POST" });
    const json = await res.json();
    if (json.url) {
      window.location.href = json.url;
    } else {
      toast.error(json.error ?? t("portalFailed"));
      setManaging(false);
    }
  }

  const isPro = data?.plan === "pro";

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl text-foreground">{t("title")}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t("subtitle")}</p>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-36 rounded-2xl bg-muted" />
          <Skeleton className="h-24 rounded-2xl bg-muted" />
        </div>
      ) : !data ? (
        <p className="text-muted-foreground text-sm">{t("loadFailed")}</p>
      ) : (
        <>
          {/* Current plan card */}
          <div
            className={`rounded-2xl border p-5 space-y-4 ${isPro ? "border-primary/40 bg-primary/5" : "border-border bg-card"}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isPro ? (
                  <Crown className="h-5 w-5 text-accent-strong" />
                ) : (
                  <Zap className="h-5 w-5 text-muted-foreground" />
                )}
                <div>
                  <p className="text-lg font-semibold text-foreground">
                    {isPro ? t("proName") : t("freeName")}
                  </p>
                  {isPro && data.currentPeriodEnd && (
                    <p className="text-xs text-muted-foreground">
                      {t("renews", {
                        date: new Date(data.currentPeriodEnd).toLocaleDateString(
                          locale === "ar" ? "ar-OM" : "en-GB",
                          { day: "numeric", month: "long", year: "numeric" },
                        ),
                      })}
                    </p>
                  )}
                </div>
              </div>
              {isPro ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="border-border"
                  onClick={manageSubscription}
                  disabled={managing}
                >
                  {managing ? t("opening") : t("manage")}
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={upgrade}
                  disabled={upgrading}
                >
                  {upgrading ? t("redirecting") : t("upgrade")}
                </Button>
              )}
            </div>

            {/* Feature list */}
            <div className="space-y-1.5">
              {(isPro ? PRO_FEATURES : FREE_LIMITS).map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm">
                  {isPro ? (
                    <Check className="h-3.5 w-3.5 text-accent-strong shrink-0" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0 opacity-50" />
                  )}
                  <span className={isPro ? "text-foreground" : "text-muted-foreground"}>
                    {t(f)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Usage this month */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <p className="text-sm font-medium text-foreground">{t("usageThisMonth")}</p>
            <UsageBar
              label={t("usageTransactions")}
              count={data.usage.transactions.count}
              limit={isPro ? null : data.usage.transactions.limit}
            />
            <UsageBar
              label={t("usageSms")}
              count={data.usage.sms.count}
              limit={isPro ? null : data.usage.sms.limit}
            />
          </div>

          {/* Upgrade nudge for free users */}
          {!isPro && (
            <div className="rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-5 space-y-3">
              <p className="text-sm font-medium text-foreground">{t("unlock")}</p>
              <ul className="space-y-1">
                {PRO_FEATURES.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Check className="h-3 w-3 text-accent-strong shrink-0" /> {t(f)}
                  </li>
                ))}
              </ul>
              <Button
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={upgrade}
                disabled={upgrading}
              >
                {upgrading ? t("redirectingCheckout") : t("upgrade")}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
