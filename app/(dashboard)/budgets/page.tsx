"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import type { Category, Budget } from "@/lib/db";
import { BudgetProgress } from "@/components/transactions/budget-progress";
import { InstallmentsSection } from "@/components/installments/installments-section";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trash2, Tag } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCategoryName } from "@/lib/hooks/use-category-name";
import { useCurrency } from "@/lib/hooks/use-currency";

type CategoryWithSpend = Category & {
  budget: Budget | null;
  spent: number;
};

export default function BudgetsPage() {
  const t = useTranslations("budgets");
  const catName = useCategoryName();
  const [categories, setCategories] = useState<CategoryWithSpend[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const { currency } = useCurrency();

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();

    // Fetch categories, budgets, and current month spend in parallel
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const [{ data: cats }, budgets, { data: txns }] = await Promise.all([
      supabase.from("categories").select("*").order("name"),
      fetch("/api/budgets").then((r) => r.json()),
      supabase
        .from("transactions")
        .select("category_id, amount")
        .eq("type", "debit")
        .eq("is_transfer", false)
        .gte("transaction_date", monthStart),
    ]);

    const spendMap: Record<string, number> = {};
    (txns ?? []).forEach((t: { category_id: string | null; amount: number }) => {
      if (t.category_id)
        spendMap[t.category_id] = (spendMap[t.category_id] ?? 0) + Number(t.amount);
    });

    type BudgetWithCategory = Budget & { category?: Category | null };
    const budgetsArr = (Array.isArray(budgets) ? budgets : []) as BudgetWithCategory[];
    const budgetedIds = new Set(budgetsArr.map((b) => b.category_id));

    // Active budgets — built from the API response (includes joined category),
    // so a budget always shows even if its category isn't in the categories list.
    const active: CategoryWithSpend[] = budgetsArr.map((b) => {
      const cat = b.category ?? (cats ?? []).find((c) => c.id === b.category_id);
      return {
        ...(cat ??
          ({ id: b.category_id, name: "Category", icon: "📦", color: "#888888" } as Category)),
        budget: b,
        spent: spendMap[b.category_id] ?? 0,
      };
    });

    // Categories that don't yet have a budget
    const without: CategoryWithSpend[] = (cats ?? [])
      .filter((c) => !budgetedIds.has(c.id))
      .map((c) => ({ ...c, budget: null, spent: spendMap[c.id] ?? 0 }));

    const result = [...active, ...without];

    setCategories(result);
    const initInputs: Record<string, string> = {};
    result.forEach((c) => {
      initInputs[c.id] = c.budget ? String(c.budget.amount) : "";
    });
    setInputs(initInputs);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveBudget(categoryId: string) {
    const val = parseFloat(inputs[categoryId]);
    if (!val || val <= 0) return;
    setSaving((s) => ({ ...s, [categoryId]: true }));
    await fetch("/api/budgets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category_id: categoryId, amount: val }),
    });
    setSaving((s) => ({ ...s, [categoryId]: false }));
    load();
  }

  async function deleteBudget(budgetId: string) {
    await fetch(`/api/budgets/${budgetId}`, { method: "DELETE" });
    load();
  }

  if (loading) {
    return (
      <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-8 w-32 bg-muted" />
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  const categoriesWithBudget = categories.filter((c) => c.budget);
  const categoriesWithout = categories.filter((c) => !c.budget);

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-foreground">{t("title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("subtitle")}</p>
        </div>
        <Link href="/categories">
          <Button size="sm" variant="outline" className="border-border">
            <Tag className="h-4 w-4 me-1" /> {t("categoriesLink")}
          </Button>
        </Link>
      </div>

      <Tabs defaultValue="monthly">
        <TabsList className="grid grid-cols-2 w-full bg-secondary">
          <TabsTrigger value="monthly">{t("monthly")}</TabsTrigger>
          <TabsTrigger value="installments">{t("installments")}</TabsTrigger>
        </TabsList>

        <TabsContent value="monthly" className="space-y-8 pt-4">
          {/* Active budgets */}
          {categoriesWithBudget.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-medium text-foreground">{t("activeBudgets")}</h2>
              {categoriesWithBudget.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-border bg-card shadow-soft p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{c.icon}</span>
                      <span className="font-medium text-foreground">{catName(c.name)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <Input
                          type="number"
                          min="1"
                          className="w-28 h-8 text-sm bg-background border-border text-right font-mono"
                          value={inputs[c.id] ?? ""}
                          onChange={(e) => setInputs((s) => ({ ...s, [c.id]: e.target.value }))}
                          onKeyDown={(e) => e.key === "Enter" && saveBudget(c.id)}
                        />
                        <Button
                          size="sm"
                          className="h-8 bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
                          onClick={() => saveBudget(c.id)}
                          disabled={saving[c.id]}
                        >
                          {saving[c.id] ? "…" : t("save")}
                        </Button>
                      </div>
                      <button
                        onClick={() => c.budget && deleteBudget(c.budget.id)}
                        className="text-muted-foreground hover:text-destructive transition-colors p-1"
                        aria-label={t("removeBudget")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <BudgetProgress
                    spent={c.spent}
                    limit={Number(c.budget!.amount)}
                    currency={currency}
                  />
                </div>
              ))}
            </section>
          )}

          {/* No budgets yet */}
          {categoriesWithBudget.length === 0 && (
            <div className="rounded-2xl border border-border bg-card shadow-soft p-8 text-center text-muted-foreground">
              <p className="text-sm">{t("noBudgets")}</p>
              <p className="text-xs mt-1">{t("setBudgetSub")}</p>
            </div>
          )}

          {/* Add budgets */}
          {categoriesWithout.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-medium text-foreground">{t("setBudget")}</h2>
              {categoriesWithout.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-border bg-card shadow-soft p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{c.icon}</span>
                    <span className="font-medium text-foreground">{catName(c.name)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      min="1"
                      placeholder={t("amountPlaceholder")}
                      className="w-28 h-8 text-sm bg-background border-border text-right font-mono"
                      value={inputs[c.id] ?? ""}
                      onChange={(e) => setInputs((s) => ({ ...s, [c.id]: e.target.value }))}
                      onKeyDown={(e) => e.key === "Enter" && saveBudget(c.id)}
                    />
                    <Button
                      size="sm"
                      className="h-8 bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
                      onClick={() => saveBudget(c.id)}
                      disabled={saving[c.id] || !inputs[c.id]}
                    >
                      {saving[c.id] ? "…" : t("set")}
                    </Button>
                  </div>
                </div>
              ))}
            </section>
          )}
        </TabsContent>

        <TabsContent value="installments" className="pt-4">
          <InstallmentsSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}
