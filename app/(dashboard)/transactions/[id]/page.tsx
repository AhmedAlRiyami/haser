"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import type { Transaction, Category } from "@/lib/db";
import { CategoryBadge } from "@/components/transactions/category-badge";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCategoryName } from "@/lib/hooks/use-category-name";
import { useCurrency } from "@/lib/hooks/use-currency";

export default function TransactionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const t = useTranslations("transactionDetail");
  const catName = useCategoryName();
  const { id } = use(params);
  const router = useRouter();
  const [tx, setTx] = useState<Transaction | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [txType, setTxType] = useState<"debit" | "credit">("debit");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showScopeDialog, setShowScopeDialog] = useState(false);
  const { fmtTx, isForeign } = useCurrency();

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("categories")
      .select("*")
      .order("name")
      .then(({ data }) => setCategories(data ?? []));
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("transactions")
      .select("*, category:categories(*)")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        if (data) {
          setTx(data as Transaction);
          setCategoryId(data.category_id ?? null);
          setNote(data.note ?? "");
          setAmountStr(String(data.amount));
          setTxType(data.type === "credit" ? "credit" : "debit");
        }
        setLoading(false);
      });
  }, [id]);

  // Check if category actually changed
  const categoryChanged = tx && (categoryId ?? null) !== (tx.category_id ?? null);
  const parsedAmount = Number(amountStr);
  const amountValid = Number.isFinite(parsedAmount) && parsedAmount > 0;

  function handleSaveClick() {
    if (categoryChanged) {
      // Ask: just this one or always for this merchant?
      setShowScopeDialog(true);
    } else {
      // Only note changed — save directly
      doSave(false);
    }
  }

  async function doSave(applyToMerchant: boolean) {
    setShowScopeDialog(false);
    setSaving(true);
    await fetch(`/api/transactions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category_id: categoryId ?? null,
        note: note || null,
        amount: amountValid ? parsedAmount : undefined,
        type: txType,
        apply_to_merchant: applyToMerchant,
      }),
    });
    setSaving(false);
    router.push("/transactions");
  }

  async function handleDelete() {
    setDeleting(true);
    await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    router.push("/transactions");
  }

  if (loading) {
    return (
      <div className="p-4 md:p-8 max-w-xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48 bg-muted" />
        <Skeleton className="h-32 bg-muted rounded-lg" />
      </div>
    );
  }

  if (!tx) return <div className="p-8 text-muted-foreground">{t("notFound")}</div>;
  const amount = fmtTx(Number(tx.amount), tx.currency);
  const isCredit = tx.type === "credit";

  return (
    <div className="p-4 md:p-8 max-w-xl mx-auto space-y-6">
      <button
        onClick={() => router.push("/transactions")}
        className="flex items-center gap-1 text-muted-foreground hover:text-foreground text-sm"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      {/* Transaction summary card */}
      <div className="rounded-2xl border border-border bg-card shadow-soft p-5 space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-lg font-semibold text-foreground">{tx.merchant}</p>
            <p className="text-sm text-muted-foreground">
              {new Date(tx.transaction_date).toLocaleDateString("en-GB", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <div className="text-end">
            <p
              className={`text-xl font-mono font-semibold ${isCredit ? "text-success" : "text-foreground"}`}
            >
              {isCredit ? "+" : "-"}
              {amount}
            </p>
            {/* A card used abroad is billed in the merchant's currency. Say so
                rather than let the figure read as the account's own. */}
            {isForeign(tx.currency) && (
              <p className="text-xs text-muted-foreground mt-0.5">{t("chargedAbroad")}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 text-sm text-muted-foreground pt-1 border-t border-border">
          <span>Account: {tx.account}</span>
          <span>·</span>
          <span className="capitalize">{tx.source}</span>
        </div>
      </div>

      {/* Edit form */}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="amount">{t("amount")}</Label>
            <Input
              id="amount"
              type="number"
              inputMode="decimal"
              step="0.001"
              min="0.001"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="bg-card border-border font-mono"
            />
            {!amountValid && <p className="text-xs text-destructive">{t("amountAboveZero")}</p>}
          </div>
          <div className="space-y-2">
            <Label>{t("type")}</Label>
            <Select
              value={txType}
              onValueChange={(v) => {
                if (v === "debit" || v === "credit") setTxType(v);
              }}
            >
              <SelectTrigger className="bg-card border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="debit">{t("typeDebit")}</SelectItem>
                <SelectItem value="credit">{t("typeCredit")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>{t("category")}</Label>
          <Select
            value={categoryId ?? "none"}
            onValueChange={(v) => setCategoryId(v === "none" ? null : v)}
          >
            <SelectTrigger className="bg-card border-border">
              <SelectValue placeholder={t("categoryPlaceholder")}>
                {categoryId ? (
                  <CategoryBadge category={categories.find((c) => c.id === categoryId)} />
                ) : (
                  "Uncategorized"
                )}
              </SelectValue>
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

        <div className="space-y-2">
          <Label htmlFor="note">{t("note")}</Label>
          <textarea
            id="note"
            className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
            rows={3}
            placeholder={t("notePlaceholder")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={handleSaveClick}
            disabled={saving || !amountValid}
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>

          <Dialog>
            <DialogTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:bg-destructive/10"
                />
              }
            >
              <Trash2 className="h-4 w-4" />
            </DialogTrigger>
            <DialogContent className="bg-card border-border">
              <DialogHeader>
                <DialogTitle>{t("deleteTitle")}</DialogTitle>
                <DialogDescription>
                  {t("deleteDesc", { merchant: tx.merchant, amount })}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="ghost">{t("cancel")}</Button>
                <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
                  {deleting ? t("deleting") : t("delete")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Scope dialog: just this one or always for this merchant? */}
      <Dialog
        open={showScopeDialog}
        onOpenChange={(open) => {
          if (!open) setShowScopeDialog(false);
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t("applyCategory")}</DialogTitle>
            <DialogDescription>
              Change to{" "}
              <span className="font-medium text-foreground">
                {categoryId
                  ? (categories.find((c) => c.id === categoryId)?.name ?? "category")
                  : "Uncategorized"}
              </span>{" "}
              for <span className="font-mono text-foreground">{tx.merchant}</span>.{t("howApply")}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Button
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => doSave(true)}
            >
              {t("alwaysThisMerchant")}
            </Button>
            <Button
              variant="outline"
              className="w-full border-border"
              onClick={() => doSave(false)}
            >
              {t("justThisTransaction")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
