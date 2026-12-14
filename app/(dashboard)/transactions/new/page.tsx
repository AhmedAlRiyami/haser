"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import type { Category } from "@/lib/db";
import { CURRENCIES } from "@/lib/currency";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, ClipboardPaste, Wand2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCategoryName } from "@/lib/hooks/use-category-name";
import { toast } from "sonner";

type ParseResult = {
  account: string | null;
  amount: number | null;
  currency: string | null;
  merchant: string | null;
  type: "debit" | "credit" | null;
  date: string | null;
  category_id: string | null;
  missingFields: string[];
};

export default function NewTransactionPage() {
  const t = useTranslations("newTransaction");
  const catName = useCategoryName();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Paste-a-message panel
  const [raw, setRaw] = useState("");
  const [parsing, setParsing] = useState(false);

  const [form, setForm] = useState({
    merchant: "",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    type: "debit" as "debit" | "credit",
    account: "",
    category_id: "none",
    currency: "",
    note: "",
  });

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("categories")
      .select("*")
      .order("name")
      .then(({ data }) => setCategories(data ?? []));
    // Default the currency picker to the user's own; a pasted message that
    // names another one overrides it.
    fetch("/api/settings/currency")
      .then((r) => r.json())
      .then((d) => {
        if (d?.currency) setForm((f) => (f.currency ? f : { ...f, currency: d.currency }));
      })
      .catch(() => {});
  }, []);

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  /**
   * Run the pasted message through the same extraction the iPhone Shortcut
   * path uses, then drop whatever came back into the form. Only fields the
   * parser actually resolved are written — a null never wipes something the
   * user already typed.
   */
  async function extractFromMessage() {
    const message = raw.trim();
    if (!message) return toast.error(t("pasteEmpty"));

    setParsing(true);
    let res: Response;
    try {
      res = await fetch("/api/transactions/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
    } catch {
      setParsing(false);
      return toast.error(t("pasteFailed"));
    }
    setParsing(false);

    if (!res.ok) return toast.error(t("pasteFailed"));
    const p: ParseResult = await res.json();

    const filled: Partial<typeof form> = {};
    if (p.merchant) filled.merchant = p.merchant;
    if (p.amount != null) filled.amount = String(p.amount);
    if (p.date) filled.date = p.date;
    if (p.type) filled.type = p.type;
    if (p.account) filled.account = p.account;
    if (p.currency) filled.currency = p.currency;
    if (p.category_id) filled.category_id = p.category_id;

    if (Object.keys(filled).length === 0) return toast.error(t("pasteNothing"));

    setForm((f) => ({ ...f, ...filled }));
    // Keep the note pointing back at what the figures came from.
    if (!form.note) set("note", message.slice(0, 300));

    toast.success(t("pasteFilled"));
    if (p.missingFields.length > 0) {
      toast.warning(t("pasteMissing", { fields: p.missingFields.join("، ") }));
    }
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
      ...(form.currency ? { currency: form.currency } : {}),
      source: "manual",
    };

    const res = await fetch("/api/transactions/manual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const json = await res.json();
      setError(json.error ?? t("saveFailed"));
      setSubmitting(false);
      return;
    }

    router.push("/transactions");
  }

  return (
    <div className="p-4 md:p-8 max-w-xl mx-auto space-y-6">
      <button
        onClick={() => router.push("/transactions")}
        className="flex items-center gap-1 text-muted-foreground hover:text-foreground text-sm"
      >
        <ArrowLeft className="h-4 w-4" /> {t("back")}
      </button>

      {/* Paste a bank message and let the parser fill the form */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ClipboardPaste className="h-4 w-4" /> {t("pasteTitle")}
          </CardTitle>
          <p className="text-sm text-muted-foreground">{t("pasteHint")}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <textarea
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
            rows={3}
            placeholder={t("pastePlaceholder")}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
          />
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={extractFromMessage}
              disabled={parsing || !raw.trim()}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Wand2 className="h-4 w-4 me-1" />
              {parsing ? t("pasteWorking") : t("pasteAction")}
            </Button>
            {raw && (
              <Button
                type="button"
                variant="outline"
                className="border-border"
                onClick={() => setRaw("")}
              >
                {t("pasteClear")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-xl">{t("title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label htmlFor="merchant">{t("merchant")} *</Label>
                <Input
                  id="merchant"
                  placeholder={t("merchantPlaceholder")}
                  value={form.merchant}
                  onChange={(e) => set("merchant", e.target.value)}
                  required
                  className="bg-background border-border"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">{t("amount")} *</Label>
                <Input
                  id="amount"
                  type="number"
                  min="0.001"
                  step="0.001"
                  placeholder={t("amountPlaceholder")}
                  value={form.amount}
                  onChange={(e) => set("amount", e.target.value)}
                  required
                  className="bg-background border-border"
                />
              </div>

              <div className="space-y-2">
                <Label>{t("currency")}</Label>
                <Select value={form.currency} onValueChange={(v) => v && set("currency", v)}>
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

              <div className="space-y-2">
                <Label htmlFor="date">{t("date")} *</Label>
                <Input
                  id="date"
                  type="date"
                  value={form.date}
                  onChange={(e) => set("date", e.target.value)}
                  required
                  className="bg-background border-border"
                />
              </div>

              <div className="space-y-2">
                <Label>{t("type")}</Label>
                <Select value={form.type} onValueChange={(v) => v && set("type", v)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="debit">{t("debitOption")}</SelectItem>
                    <SelectItem value="credit">{t("creditOption")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 col-span-2">
                <Label>{t("category")}</Label>
                <Select value={form.category_id} onValueChange={(v) => v && set("category_id", v)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder={t("uncategorized")} />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="none">{t("uncategorized")}</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.icon} {catName(c.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 col-span-2">
                <Label htmlFor="account">{t("account")}</Label>
                <Input
                  id="account"
                  placeholder={t("accountPlaceholder")}
                  value={form.account}
                  onChange={(e) => set("account", e.target.value)}
                  className="bg-background border-border"
                />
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

            <Button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={submitting}
            >
              {submitting ? t("saving") : t("save")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
