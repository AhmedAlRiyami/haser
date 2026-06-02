"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import type { Category } from "@/lib/db";
import { ApiKeyDisplay } from "@/components/ui/api-key-display";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, Check, Smartphone } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgetCategoryId, setBudgetCategoryId] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [savingBudget, setSavingBudget] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.auth.getUser().then(async ({ data: { user } }) => {
        if (!user) return;
        const { data } = await supabase.from("users").select("api_key").eq("id", user.id).single();
        setApiKey(data?.api_key ?? null);
      }),
      supabase.from("categories").select("*").order("name").then(({ data }) => setCategories(data ?? [])),
    ]).finally(() => setLoading(false));
  }, []);

  async function saveBudgetAndFinish() {
    if (budgetCategoryId && budgetAmount) {
      setSavingBudget(true);
      await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category_id: budgetCategoryId, amount: parseFloat(budgetAmount) }),
      });
      setSavingBudget(false);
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
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {[1, 2].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
              step > s ? "bg-success text-white" :
              step === s ? "bg-primary text-white" :
              "bg-secondary text-muted-foreground"
            }`}>
              {step > s ? <Check className="h-3.5 w-3.5" /> : s}
            </div>
            {s < 2 && <div className={`w-8 h-px ${step > s ? "bg-success" : "bg-border"}`} />}
          </div>
        ))}
      </div>

      <div className="w-full max-w-md space-y-6">

        {step === 1 && (
          <>
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-2">
                <Smartphone className="h-6 w-6 text-primary" />
              </div>
              <h1 className="text-2xl font-semibold text-foreground">Your API key</h1>
              <p className="text-sm text-muted-foreground">
                Copy this key and paste it into your iPhone Shortcut. It tells Haser which account to save transactions to.
              </p>
            </div>

            {apiKey ? (
              <div className="space-y-3">
                <Label className="text-xs text-muted-foreground uppercase tracking-wider">API key</Label>
                <ApiKeyDisplay apiKey={apiKey} />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center">Loading your key…</p>
            )}

            <div className="rounded-2xl border border-border bg-card shadow-soft p-4 space-y-2 text-xs text-muted-foreground">
              <p className="font-medium text-foreground text-sm">How to use it</p>
              <ol className="space-y-1.5 list-decimal list-inside">
                <li>Open <strong className="text-foreground">Shortcuts</strong> on your iPhone</li>
                <li>Set up an automation triggered by your bank notification</li>
                <li>Add a POST request to <code className="text-primary">/api/transactions</code></li>
                <li>Set header: <code className="text-primary">Authorization: Bearer YOUR_KEY</code></li>
              </ol>
              <p className="pt-1">You can always find this key again under <strong className="text-foreground">Settings → API Key</strong>.</p>
            </div>

            <Button
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => setStep(2)}
            >
              Next <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </>
        )}

        {step === 2 && (
          <>
            <div className="text-center space-y-2">
              <h1 className="text-2xl font-semibold text-foreground">Set your first budget</h1>
              <p className="text-sm text-muted-foreground">
                Optional — set a monthly spending limit for one category to get started.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card shadow-soft p-5 space-y-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={budgetCategoryId} onValueChange={(v) => v && setBudgetCategoryId(v)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder="Pick a category" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Monthly limit</Label>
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
                disabled={savingBudget}
              >
                {savingBudget ? "Saving…" : "Save & go to dashboard"}
              </Button>
              <Button
                variant="ghost"
                className="w-full text-muted-foreground hover:text-foreground"
                onClick={finish}
              >
                Skip for now
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
