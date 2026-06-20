"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { CURRENCIES } from "@/lib/currency";
import type { Category } from "@/lib/db";
import { ApiKeyDisplay } from "@/components/ui/api-key-display";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, Check, Smartphone, Wallet, RefreshCw } from "lucide-react";

const TOTAL_STEPS = 4;

export default function OnboardingPage() {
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
        .then((json) => { if (json?.api_key) setApiKey(json.api_key); }),
      fetch("/api/settings/profile")
        .then((r) => r.ok ? r.json() : null)
        .then((json) => {
          if (json?.name) setName(json.name);
          if (json?.currency) setCurrency(json.currency);
        }),
      supabase.from("categories").select("*").order("name")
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
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
              step > s ? "bg-success text-white" :
              step === s ? "bg-primary text-white" :
              "bg-secondary text-muted-foreground"
            }`}>
              {step > s ? <Check className="h-3.5 w-3.5" /> : s}
            </div>
            {s < TOTAL_STEPS && <div className={`w-8 h-px ${step > s ? "bg-success" : "bg-border"}`} />}
          </div>
        ))}
      </div>

      <div className="w-full max-w-md space-y-6">

        {/* ── Step 1: Profile ── */}
        {step === 1 && (
          <>
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-2">
                <Wallet className="h-6 w-6 text-primary" />
              </div>
              <h1 className="text-2xl font-semibold text-foreground">Welcome to Haser</h1>
              <p className="text-sm text-muted-foreground">
                Let's get your account set up in a few quick steps.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card shadow-soft p-5 space-y-4">
              <div className="space-y-2">
                <Label>Your name <span className="text-muted-foreground font-normal">(optional)</span></Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ahmed"
                  className="bg-background border-border"
                />
              </div>
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select value={currency} onValueChange={(v) => v && setCurrency(v)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.code} — {c.name}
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
              Continue <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </>
        )}

        {/* ── Step 2: API key ── */}
        {step === 2 && (
          <>
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-2">
                <Smartphone className="h-6 w-6 text-primary" />
              </div>
              <h1 className="text-2xl font-semibold text-foreground">Your API key</h1>
              <p className="text-sm text-muted-foreground">
                This key connects your iPhone Shortcut to your Haser account. Copy it now — it won't be shown again.
              </p>
            </div>

            {apiKey ? (
              <div className="space-y-3">
                <Label className="text-xs text-muted-foreground uppercase tracking-wider">API key</Label>
                <ApiKeyDisplay apiKey={apiKey} />
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground text-center">
                Key already revealed — find it under <strong className="text-foreground">Settings → API Key</strong>.
              </div>
            )}

            <Button
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => setStep(3)}
            >
              Next <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </>
        )}

        {/* ── Step 3: Install Shortcut ── */}
        {step === 3 && (
          <>
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-2">
                <RefreshCw className="h-6 w-6 text-primary" />
              </div>
              <h1 className="text-2xl font-semibold text-foreground">Set up the Shortcut</h1>
              <p className="text-sm text-muted-foreground">
                Install the Haser Shortcut on your iPhone to automatically forward bank SMS to your account.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card shadow-soft p-5 space-y-4 text-sm">
              <div className="space-y-3">
                <div className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">1</span>
                  <div>
                    <p className="font-medium text-foreground">Open Shortcuts on your iPhone</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Tap the button below to launch the app directly.</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">2</span>
                  <div>
                    <p className="font-medium text-foreground">Create a new automation</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Trigger: <em>Message received</em> from your bank sender.</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">3</span>
                  <div>
                    <p className="font-medium text-foreground">Add a "Get Contents of URL" action</p>
                    <p className="text-xs text-muted-foreground mt-0.5 space-y-1">
                      <span className="block">URL: <code className="bg-muted px-1 rounded text-primary">/api/transactions/sms</code></span>
                      <span className="block">Method: <code className="bg-muted px-1 rounded">POST</code></span>
                      <span className="block">Header: <code className="bg-muted px-1 rounded">Authorization: Bearer YOUR_KEY</code></span>
                      <span className="block">Body (JSON): <code className="bg-muted px-1 rounded">{`{"message": "..."}`}</code></span>
                    </p>
                  </div>
                </div>
              </div>

              <a
                href="shortcuts://"
                className="block w-full text-center py-2.5 rounded-xl bg-secondary text-foreground text-sm font-medium hover:bg-secondary/80 transition-colors"
              >
                Open Shortcuts ↗
              </a>
            </div>

            <div className="space-y-2">
              <Button
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => setStep(4)}
              >
                Done, next <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                className="w-full text-muted-foreground hover:text-foreground text-sm"
                onClick={() => setStep(4)}
              >
                Skip for now
              </Button>
            </div>
          </>
        )}

        {/* ── Step 4: First budget ── */}
        {step === 4 && (
          <>
            <div className="text-center space-y-2">
              <h1 className="text-2xl font-semibold text-foreground">Set your first budget</h1>
              <p className="text-sm text-muted-foreground">
                Optional — add a monthly limit for one category. You'll get an alert when you're close.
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
                <Label>Monthly limit ({currency})</Label>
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
                {saving ? "Saving…" : "Finish setup"}
              </Button>
              <Button
                variant="ghost"
                className="w-full text-muted-foreground hover:text-foreground"
                onClick={finish}
              >
                Skip, go to dashboard
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
