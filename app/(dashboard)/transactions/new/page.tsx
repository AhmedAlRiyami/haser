"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import type { Category } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";

export default function NewTransactionPage() {
  const t = useTranslations("newTransaction");
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    merchant: "",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    type: "debit" as "debit" | "credit",
    account: "",
    category_id: "none",
    note: "",
  });

  useEffect(() => {
    const supabase = createClient();
    supabase.from("categories").select("*").order("name").then(({ data }) => setCategories(data ?? []));
  }, []);

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const body = {
      merchant: form.merchant,
      amount: parseFloat(form.amount),
      date: form.date,
      type: form.type,
      account: form.account || "manual",
      category_id: form.category_id === "none" ? null : form.category_id,
      note: form.note || null,
      source: "manual",
    };

    const res = await fetch("/api/transactions/manual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const json = await res.json();
      setError(json.error ?? "Something went wrong");
      setSubmitting(false);
      return;
    }

    router.push("/transactions");
  }

  return (
    <div className="p-4 md:p-8 max-w-xl mx-auto space-y-6">
      <button onClick={() => router.push("/transactions")} className="flex items-center gap-1 text-muted-foreground hover:text-foreground text-sm">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-xl">{t("title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label htmlFor="merchant">Merchant *</Label>
                <Input id="merchant" placeholder={t("merchantPlaceholder")} value={form.merchant}
                  onChange={(e) => set("merchant", e.target.value)} required className="bg-background border-border" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount *</Label>
                <Input id="amount" type="number" min="0.01" step="0.01" placeholder={t("amountPlaceholder")}
                  value={form.amount} onChange={(e) => set("amount", e.target.value)} required className="bg-background border-border" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Date *</Label>
                <Input id="date" type="date" value={form.date}
                  onChange={(e) => set("date", e.target.value)} required className="bg-background border-border" />
              </div>

              <div className="space-y-2">
                <Label>{t("type")}</Label>
                <Select value={form.type} onValueChange={(v) => v && set("type", v)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="debit">Debit (expense)</SelectItem>
                    <SelectItem value="credit">Credit (income)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t("category")}</Label>
                <Select value={form.category_id} onValueChange={(v) => v && set("category_id", v)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder={t("uncategorized")} />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="none">{t("uncategorized")}</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 col-span-2">
                <Label htmlFor="account">Account (last 4 digits)</Label>
                <Input id="account" placeholder={t("accountPlaceholder")} value={form.account}
                  onChange={(e) => set("account", e.target.value)} className="bg-background border-border" />
              </div>

              <div className="space-y-2 col-span-2">
                <Label htmlFor="note">{t("note")}</Label>
                <textarea
                  id="note"
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                  rows={2}
                  placeholder={t("notePlaceholder")}
                  value={form.note}
                  onChange={(e) => set("note", e.target.value)}
                />
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90" disabled={submitting}>
              {submitting ? "Saving…" : "Save transaction"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
