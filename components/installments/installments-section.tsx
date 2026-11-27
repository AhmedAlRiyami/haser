"use client";

import { useState, useEffect, useCallback } from "react";
import type { Category } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, Trash2, CheckCircle2, Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCategoryName } from "@/lib/hooks/use-category-name";
import { useCurrency } from "@/lib/hooks/use-currency";

type Installment = {
  id: string;
  name: string;
  total_amount: number;
  already_paid: number;
  category_id: string | null;
  start_date: string;
  category: Category | null;
  tracked_from_tx: number;
  total_paid: number;
  remaining: number;
  pct: number;
};

export function InstallmentsSection() {
  const t = useTranslations("installments");
  const catName = useCategoryName();
  const [items, setItems] = useState<Installment[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [total, setTotal] = useState("");
  const [alreadyPaid, setAlreadyPaid] = useState("");
  const [categoryId, setCategoryId] = useState<string>("none");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Installment | null>(null);

  const [editTarget, setEditTarget] = useState<Installment | null>(null);
  const [editTotal, setEditTotal] = useState("");
  const [editRemaining, setEditRemaining] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const { fmt } = useCurrency();

  function openEdit(inst: Installment) {
    setEditTarget(inst);
    setEditTotal(String(inst.total_amount));
    setEditRemaining(String(inst.remaining));
    setEditError(null);
  }

  async function handleEditSave() {
    if (!editTarget) return;
    setEditError(null);
    const totalNum = parseFloat(editTotal);
    const remainingNum = parseFloat(editRemaining);

    if (!totalNum || totalNum <= 0) return setEditError("Total amount must be greater than 0");
    if (isNaN(remainingNum) || remainingNum < 0) return setEditError("Remaining cannot be negative");
    if (remainingNum > totalNum) return setEditError("Remaining cannot exceed the total amount");

    // Remaining = total − already_paid − tracked transactions, so editing
    // Remaining means solving for already_paid with the tracked part fixed.
    const alreadyPaid = totalNum - editTarget.tracked_from_tx - remainingNum;
    if (alreadyPaid < 0) {
      return setEditError(
        `Remaining is too large. ${fmt(editTarget.tracked_from_tx, { decimals: 3 })} is already tracked from transactions.`,
      );
    }

    setEditSaving(true);
    const res = await fetch(`/api/installments/${editTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ total_amount: totalNum, already_paid: alreadyPaid }),
    });
    setEditSaving(false);

    if (!res.ok) {
      const err = await res.json().catch(() => null);
      setEditError(err?.error ?? "Failed to save");
      return;
    }
    setEditTarget(null);
    load();
  }

  const load = useCallback(async () => {
    setLoading(true);
    const [instRes, catRes] = await Promise.all([
      fetch("/api/installments").then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
    ]);
    setItems(Array.isArray(instRes) ? instRes : []);
    setCategories(Array.isArray(catRes) ? catRes : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleAdd() {
    setError(null);
    const totalNum = parseFloat(total);
    const paidNum = parseFloat(alreadyPaid || "0");

    if (!name.trim()) return setError("Name is required");
    if (!totalNum || totalNum <= 0) return setError("Total amount must be greater than 0");
    if (paidNum < 0) return setError("Already paid cannot be negative");
    if (paidNum > totalNum) return setError("Already paid cannot exceed total");

    setSaving(true);
    const res = await fetch("/api/installments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        total_amount: totalNum,
        already_paid: paidNum,
        category_id: categoryId === "none" ? null : categoryId,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      setError(err.error ?? "Failed to create");
      setSaving(false);
      return;
    }

    setName("");
    setTotal("");
    setAlreadyPaid("");
    setCategoryId("none");
    setShowAdd(false);
    setSaving(false);
    load();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await fetch(`/api/installments/${deleteTarget.id}`, { method: "DELETE" });
    setDeleteTarget(null);
    load();
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl bg-muted" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header with add button */}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-foreground">{t("active")}</h2>
        <Button
          size="sm"
          className="h-8 bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
          onClick={() => { setShowAdd(true); setError(null); }}
        >
          <Plus className="h-3.5 w-3.5 mr-1" /> New
        </Button>
      </div>

      {/* Empty state */}
      {items.length === 0 && (
        <div className="rounded-2xl border border-border bg-card shadow-soft p-8 text-center text-muted-foreground">
          <p className="text-sm">{t("none")}</p>
          <p className="text-xs mt-1">Track a loan, financing, or any payment plan over time.</p>
        </div>
      )}

      {/* Installments list */}
      {items.map((inst) => {
        const isDone = inst.pct >= 100;
        const barColor = isDone ? "bg-success" : inst.pct >= 80 ? "bg-warning" : "bg-primary";

        return (
          <div key={inst.id} className="rounded-2xl border border-border bg-card shadow-soft p-4 space-y-3 group">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-lg shrink-0">{inst.category?.icon ?? "💳"}</span>
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate">{inst.name}</p>
                  {inst.category && (
                    <p className="text-xs text-muted-foreground truncate">via {catName(inst.category.name)}</p>
                  )}
                </div>
                {isDone && (
                  <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                )}
              </div>
              <div className="flex items-center shrink-0">
                <button
                  onClick={() => openEdit(inst)}
                  className="text-muted-foreground hover:text-foreground transition-colors p-1"
                  aria-label="Edit installment"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setDeleteTarget(inst)}
                  className="text-muted-foreground hover:text-destructive transition-colors p-1"
                  aria-label="Delete installment"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-mono text-foreground">
                  {fmt(inst.total_paid, { decimals: 3 })}
                </span>
                <span className="text-muted-foreground">
                  of <span className="font-mono">{fmt(Number(inst.total_amount), { decimals: 3 })}</span>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${barColor}`}
                  style={{ width: `${inst.pct}%` }}
                />
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className={isDone ? "text-success font-medium" : "text-muted-foreground"}>
                  {isDone ? "Paid in full" : `${Math.round(inst.pct)}%`}
                </span>
                <span className="text-muted-foreground">
                  {isDone ? "" : <>Remaining: <span className="font-mono text-foreground">{fmt(inst.remaining, { decimals: 3 })}</span></>}
                </span>
              </div>
            </div>
          </div>
        );
      })}

      {/* Add dialog */}
      <Dialog open={showAdd} onOpenChange={(open) => { if (!open) setShowAdd(false); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("new")}</DialogTitle>
            <DialogDescription>
              Track a loan, financing, or any long-term payment plan.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            <div className="space-y-2">
              <Label htmlFor="inst-name">{t("name")}</Label>
              <Input
                id="inst-name"
                placeholder={t("namePlaceholder")}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-card border-border"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="inst-total">{t("totalAmount")}</Label>
              <Input
                id="inst-total"
                type="number"
                min="0"
                step="0.001"
                placeholder={t("amountPlaceholder")}
                value={total}
                onChange={(e) => setTotal(e.target.value)}
                className="bg-card border-border font-mono"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="inst-paid">Already paid (optional)</Label>
              <Input
                id="inst-paid"
                type="number"
                min="0"
                step="0.001"
                placeholder={t("zeroPlaceholder")}
                value={alreadyPaid}
                onChange={(e) => setAlreadyPaid(e.target.value)}
                className="bg-card border-border font-mono"
              />
              <p className="text-xs text-muted-foreground">
                If you&apos;ve been paying before tracking, enter what you&apos;ve paid so far.
              </p>
            </div>

            <div className="space-y-2">
              <Label>{t("linkedCategory")}</Label>
              <Select value={categoryId} onValueChange={(v) => { if (v) setCategoryId(v); }}>
                <SelectTrigger className="bg-card border-border">
                  <SelectValue>
                    {categoryId === "none"
                      ? "None (manual tracking only)"
                      : (() => {
                          const c = categories.find((x) => x.id === categoryId);
                          return c ? `${c.icon} ${c.name}` : "Select category";
                        })()}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="none">None (manual tracking only)</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Every debit transaction in this category will count toward progress.
              </p>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={handleAdd}
              disabled={saving}
            >
              {saving ? "Creating…" : "Create installment"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => { if (!open) setEditTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("edit")}</DialogTitle>
            <DialogDescription>
              {editTarget && (
                <>
                  Adjust the totals for <span className="font-medium text-foreground">{editTarget.name}</span>.
                  {editTarget.tracked_from_tx > 0 && (
                    <> {fmt(editTarget.tracked_from_tx, { decimals: 3 })} is tracked from transactions and stays counted.</>
                  )}
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            <div className="space-y-2">
              <Label htmlFor="edit-total">{t("fullAmount")}</Label>
              <Input
                id="edit-total"
                type="number"
                min="0"
                step="0.001"
                value={editTotal}
                onChange={(e) => setEditTotal(e.target.value)}
                className="bg-card border-border font-mono"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-remaining">{t("remaining")}</Label>
              <Input
                id="edit-remaining"
                type="number"
                min="0"
                step="0.001"
                value={editRemaining}
                onChange={(e) => setEditRemaining(e.target.value)}
                className="bg-card border-border font-mono"
              />
              <p className="text-xs text-muted-foreground">
                What&apos;s still left to pay. The paid-so-far figure is worked out from this.
              </p>
            </div>

            {editError && <p className="text-sm text-destructive">{editError}</p>}

            <Button
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={handleEditSave}
              disabled={editSaving}
            >
              {editSaving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete installment?</DialogTitle>
            <DialogDescription>
              {deleteTarget && (
                <>
                  This removes <span className="font-medium text-foreground">{deleteTarget.name}</span>.
                  Your transactions stay intact. Only the installment tracker is removed.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1 border-border" onClick={() => setDeleteTarget(null)}>{t("cancel")}</Button>
            <Button variant="destructive" className="flex-1" onClick={handleDelete}>{t("delete")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
