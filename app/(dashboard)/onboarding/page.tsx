"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { CURRENCIES } from "@/lib/currency";
import type { Category } from "@/lib/db";
import { ApiKeyDisplay } from "@/components/ui/api-key-display";
import { ShortcutSetupGuide } from "@/components/shortcut-setup-guide";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowRight, Check, Smartphone, Wallet, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCategoryName } from "@/lib/hooks/use-category-name";

const TOTAL_STEPS = 4;

export default function OnboardingPage() {
  const t = useTranslations("onboarding");
  const catName = useCategoryName();
  const tc = useTranslations("common");
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);

  // Step 1 — profile
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("OMR");

  // Step 2 — API key
  const [apiKey, setApiKey] = useState<string | null>(null);

  // Step 4 — budget
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgetCategoryId, setBudgetCategoryId] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      fetch("/api/settings/initial-key")
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (json?.api_key) setApiKey(json.api_key);
        }),
      fetch("/api/settings/profile")
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (json?.name) setName(json.name);
          if (json?.currency) setCurrency(json.currency);
        }),
      supabase
        .from("categories")
        .select("*")
        .order("name")
        .then(({ data }) => setCategories(data ?? [])),
    ]).finally(() => setLoading(false));
  }, []);

  async function saveProfile() {
    await fetch("/api/settings/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() || undefined, currency }),
    });
    setStep(2);
  }

  async function saveBudgetAndFinish() {
    if (budgetCategoryId && budgetAmount) {
      setSaving(true);
      await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category_id: budgetCategoryId, amount: parseFloat(budgetAmount) }),
      });
      setSaving(false);
    }
    await finish();
  }

  async function finish() {
    await fetch("/api/settings/complete-onboarding", { method: "POST" });
    router.push("/dashboard");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
                step > s
                  ? "bg-success text-success-foreground"
                  : step === s
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground"
              }`}
            >
              {step > s ? <Check className="h-3.5 w-3.5" /> : s}
            </div>
            {s < TOTAL_STEPS && (
              <div className={`w-8 h-px ${step > s ? "bg-success" : "bg-border"}`} />
            )}
          </div>
        ))}
      </div>

      <div className="w-full max-w-md space-y-6">
        {/* ── Step 1: Profile ── */}
        {step === 1 && (
          <>
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-2">
                <Wallet className="h-6 w-6 text-accent-strong" />
              </div>
              <h1 className="font-display text-2xl text-foreground">{t("welcome")}</h1>
              <p className="text-sm text-muted-foreground">{t("intro")}</p>
            </div>

            <div className="rounded-2xl border border-border bg-card shadow-soft p-5 space-y-4">
              <div className="space-y-2">
                <Label>
                  {t("nameLabel")}{" "}
                  <span className="text-muted-foreground font-normal">{t("nameOptional")}</span>
                </Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ahmed"
                  className="bg-background border-border"
                />
              </div>
              <div className="space-y-2">
                <Label>{t("currencyLabel")}</Label>
                <Select value={currency} onValueChange={(v) => v && setCurrency(v)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.code} · {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={saveProfile}
            >
              {t("continue")} <ArrowRight className="ms-1.5 h-4 w-4" />
            </Button>
          </>
        )}

        {/* ── Step 2: API key ── */}
        {step === 2 && (
          <>
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-2">
                <Smartphone className="h-6 w-6 text-accent-strong" />
              </div>
              <h1 className="font-display text-2xl text-foreground">{t("apiKeyTitle")}</h1>
              <p className="text-sm text-muted-foreground">
                This key connects your iPhone Shortcut to your Haser account.{" "}
                <strong className="font-bold text-foreground">{t("copyItNow")}</strong>. It
                won&apos;t be shown again.
              </p>
            </div>

            {apiKey ? (
              <div className="space-y-3">
                <Label className="text-xs text-muted-foreground">{t("apiKeyLabel")}</Label>
                <ApiKeyDisplay apiKey={apiKey} />
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground text-center">
                {t.rich("keyRevealed", {
                  b: (chunks) => <strong className="text-foreground">{chunks}</strong>,
                })}
              </div>
            )}

            <Button
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => setStep(3)}
            >
              {t("next")} <ArrowRight className="ms-1.5 h-4 w-4" />
            </Button>
          </>
        )}

        {/* ── Step 3: Install Shortcut ── */}
        {step === 3 && (
          <>
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-2">
                <RefreshCw className="h-6 w-6 text-accent-strong" />
              </div>
              <h1 className="font-display text-2xl text-foreground">{t("shortcutTitle")}</h1>
              <p className="text-sm text-muted-foreground">{t("shortcutHelp")}</p>
            </div>

            <div className="rounded-2xl border border-border bg-card shadow-soft p-5">
              <ShortcutSetupGuide keyLocation="previous-step" />
            </div>

            <div className="space-y-2">
              <Button
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => setStep(4)}
              >
                {t("doneNext")} <ArrowRight className="ms-1.5 h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                className="w-full text-muted-foreground hover:text-foreground text-sm"
                onClick={() => setStep(4)}
              >
                {t("skipForNow")}
              </Button>
            </div>
          </>
        )}

        {/* ── Step 4: First budget ── */}
        {step === 4 && (
          <>
            <div className="text-center space-y-2">
              <h1 className="font-display text-2xl text-foreground">{t("budgetTitle")}</h1>
              <p className="text-sm text-muted-foreground">{t("budgetHelp")}</p>
            </div>

            <div className="rounded-2xl border border-border bg-card shadow-soft p-5 space-y-4">
              <div className="space-y-2">
                <Label>{t("categoryLabel")}</Label>
                <Select value={budgetCategoryId} onValueChange={(v) => v && setBudgetCategoryId(v)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder={t("pickCategory")} />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.icon} {catName(c.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>
                  {t("monthlyLimit")} ({currency})
                </Label>
                <Input
                  type="number"
                  min="1"
                  placeholder="e.g. 500"
                  value={budgetAmount}
                  onChange={(e) => setBudgetAmount(e.target.value)}
                  className="bg-background border-border font-mono"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Button
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={saveBudgetAndFinish}
                disabled={saving}
              >
                {saving ? tc("saving") : t("finishSetup")}
              </Button>
              <Button
                variant="ghost"
                className="w-full text-muted-foreground hover:text-foreground"
                onClick={finish}
              >
                {t("skipDashboard")}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
