"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import type { Transaction, Category } from "@/lib/db";
import { CategoryBadge } from "@/components/transactions/category-badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Search, ChevronLeft, ChevronRight, Trash2, Download, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCategoryName } from "@/lib/hooks/use-category-name";
import { useCurrency } from "@/lib/hooks/use-currency";
import { useRef } from "react";

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [type, setType] = useState("all");
  const [categoryId, setCategoryId] = useState("all");
  const [account, setAccount] = useState("all");
  const [accounts, setAccounts] = useState<string[]>([]);
  const [recurringOnly, setRecurringOnly] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageSize, setPageSize] = useState(20);
  // Pending category change awaiting the "this one vs. always" choice
  const [pendingChange, setPendingChange] = useState<{
    txId: string;
    merchant: string;
    newCatId: string | null;
  } | null>(null);

  // Load categories + distinct accounts once
  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("categories").select("*").order("name"),
      supabase.from("transactions").select("account"),
    ]).then(([{ data: cats }, { data: txns }]) => {
      setCategories(cats ?? []);
      const unique = [...new Set((txns ?? []).map((t) => t.account))].filter(Boolean).sort();
      setAccounts(unique);
    });
  }, []);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (search) params.set("search", search);
    if (type !== "all") params.set("type", type);
    if (categoryId !== "all") params.set("category_id", categoryId);
    if (account !== "all") params.set("account", account);
    if (recurringOnly) params.set("recurring", "true");

    const res = await fetch(`/api/transactions?${params}`);
    const json = await res.json();
    setTransactions(json.data ?? []);
    setTotal(json.total ?? 0);
    setLoading(false);
  }, [page, pageSize, search, type, categoryId, account, recurringOnly]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const totalPages = Math.ceil(total / pageSize);
  const { fmtTx } = useCurrency();
  const t = useTranslations("transactions");
  const catName = useCategoryName();

  // Called when the user picks a category in the list — opens the dialog
  // asking whether to apply just to this transaction or always for the merchant.
  // Deferred with setTimeout so the Select dropdown fully closes before the
  // Dialog opens (avoids focus-trap conflicts with base-ui).
  function requestCategoryChange(tx: Transaction, newCatId: string | null) {
    if ((tx.category_id ?? null) === newCatId) return;
    setTimeout(() => {
      setPendingChange({ txId: tx.id, merchant: tx.merchant, newCatId });
    }, 150);
  }

  async function applyCategoryChange(applyToMerchant: boolean) {
    if (!pendingChange) return;
    const { txId, merchant, newCatId } = pendingChange;
    setPendingChange(null);

    const newCat = newCatId ? (categories.find((c) => c.id === newCatId) ?? null) : null;

    // Optimistic update — the changed row, plus every same-merchant row if "always"
    setTransactions((prev) =>
      prev.map((t) => {
        const shouldUpdate = applyToMerchant ? t.merchant === merchant : t.id === txId;
        return shouldUpdate ? { ...t, category_id: newCatId, category: newCat } : t;
      }),
    );

    await fetch(`/api/transactions/${txId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category_id: newCatId, apply_to_merchant: applyToMerchant }),
    });
  }

  async function deleteTransaction(txId: string) {
    // Optimistic removal
    setTransactions((prev) => prev.filter((t) => t.id !== txId));
    setTotal((t) => Math.max(0, t - 1));
    await fetch(`/api/transactions/${txId}`, { method: "DELETE" });
  }

  function formatAmount(tx: Transaction) {
    const sign = tx.type === "credit" ? "+" : "-";
    const color = tx.type === "credit" ? "text-success" : "text-foreground";
    return (
      <span className={`font-mono ${color}`}>
        {sign}
        {fmtTx(Number(tx.amount), tx.currency)}
      </span>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl text-foreground">{t("title")}</h1>
        <div className="flex items-center gap-2">
          <Link href="/export">
            <Button size="sm" variant="outline" className="border-border">
              <Download className="h-4 w-4 me-1" /> {t("export")}
            </Button>
          </Link>
          <Link href="/transactions/new">
            <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="h-4 w-4 me-1" /> {t("add")}
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        {/* Row 1: Search + Type */}
        <div className="flex gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9 bg-card border-border"
              placeholder={t("searchPlaceholder")}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setSearch(searchInput);
                  setPage(1);
                }
              }}
            />
          </div>

          <Select
            value={type}
            onValueChange={(v) => {
              if (v) {
                setType(v);
                setPage(1);
              }
            }}
          >
            <SelectTrigger className="w-36 shrink-0 bg-card border-border">
              <span className="text-sm text-muted-foreground me-1">{t("type")}:</span>
              <SelectValue>
                {type === "all" ? t("allTypes") : type === "debit" ? t("debit") : t("credit")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="all">{t("allTypes")}</SelectItem>
              <SelectItem value="debit">{t("debit")}</SelectItem>
              <SelectItem value="credit">{t("credit")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Row 2: Category + Account + Recurring */}
        <div className="flex gap-3">
          <Select
            value={categoryId}
            onValueChange={(v) => {
              if (v) {
                setCategoryId(v);
                setPage(1);
              }
            }}
          >
            <SelectTrigger className="flex-1 min-w-0 bg-card border-border">
              <span className="text-sm text-muted-foreground me-1">{t("category")}:</span>
              <SelectValue>
                {categoryId === "all"
                  ? t("allCategories")
                  : (categories.find((c) => c.id === categoryId)?.name ?? "—")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="all">{t("allCategories")}</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.icon} {catName(c.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={account}
            onValueChange={(v) => {
              if (v) {
                setAccount(v);
                setPage(1);
              }
            }}
          >
            <SelectTrigger className="flex-1 min-w-0 bg-card border-border">
              <span className="text-sm text-muted-foreground me-1">{t("account")}:</span>
              <SelectValue>
                {account === "all" ? (
                  t("allAccounts")
                ) : (
                  <span className="font-mono text-xs truncate">{account}</span>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="all">{t("allAccounts")}</SelectItem>
              {accounts.map((a) => (
                <SelectItem key={a} value={a}>
                  <span className="font-mono text-xs">{a}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <button
            onClick={() => {
              setRecurringOnly((v) => !v);
              setPage(1);
            }}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3 h-10 rounded-md border text-sm transition-colors ${
              recurringOnly
                ? "bg-primary/10 border-primary text-accent-strong"
                : "bg-card border-border text-muted-foreground hover:text-foreground"
            }`}
            title={t("recurringOnly")}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t("recurringLabel")}</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-border overflow-hidden shadow-soft">
        {loading ? (
          <div className="space-y-px">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-3 bg-card">
                <Skeleton className="h-4 w-32 bg-muted" />
                <Skeleton className="h-5 w-20 rounded-full bg-muted" />
                <Skeleton className="h-4 w-24 bg-muted ml-auto" />
                <Skeleton className="h-4 w-20 bg-muted" />
              </div>
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <p className="text-sm">{t("noMatch")}</p>
            {(search || type !== "all" || categoryId !== "all") && (
              <button
                className="text-accent-strong text-sm mt-2 hover:underline"
                onClick={() => {
                  setSearch("");
                  setSearchInput("");
                  setType("all");
                  setCategoryId("all");
                  setPage(1);
                }}
              >
                {t("resetFilters")}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile: swipeable cards */}
            <div className="sm:hidden divide-y divide-border">
              {transactions.map((tx) => (
                <SwipeableTxCard
                  key={tx.id}
                  tx={tx}
                  amount={formatAmount(tx)}
                  onDelete={() => deleteTransaction(tx.id)}
                />
              ))}
            </div>

            {/* Desktop: table */}
            <table className="hidden sm:table w-full text-sm table-fixed">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-xs uppercase tracking-wide">
                  <th className="px-4 py-3 text-left font-medium w-full">{t("merchantCol")}</th>
                  <th className="px-4 py-3 text-left font-medium w-32">{t("categoryCol")}</th>
                  <th className="px-4 py-3 text-right font-medium w-32">{t("amountCol")}</th>
                  <th className="px-4 py-3 text-right font-medium hidden md:table-cell w-24">
                    {t("dateCol")}
                  </th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="group border-b border-border last:border-0 hover:bg-secondary/60 transition-colors cursor-pointer"
                    onClick={() => (window.location.href = `/transactions/${tx.id}`)}
                  >
                    <td className="px-4 py-3 overflow-hidden">
                      <p className="font-medium text-foreground truncate">{tx.merchant}</p>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5 truncate">
                        {tx.account}
                      </p>
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <Select
                        value={tx.category_id ?? "none"}
                        onValueChange={(v) => {
                          if (v) requestCategoryChange(tx, v === "none" ? null : v);
                        }}
                      >
                        <SelectTrigger className="h-auto w-auto gap-1 border-0 bg-transparent p-0 shadow-none hover:opacity-80 focus:ring-0 [&>svg]:opacity-50">
                          <SelectValue>
                            <CategoryBadge category={tx.category_id ? tx.category : null} />
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border">
                          <SelectItem value="none">📦 Uncategorized</SelectItem>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.icon} {catName(c.name)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">{formatAmount(tx)}</td>
                    <td className="px-4 py-3 text-right text-muted-foreground hidden md:table-cell whitespace-nowrap">
                      {new Date(tx.transaction_date).toLocaleDateString("en-GB", {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                    <td className="px-2 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        aria-label={t("deleteAria")}
                        onClick={() => deleteTransaction(tx.id)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-all"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{total} transactions</span>
        <div className="flex items-center gap-3">
          {/* Page size selector */}
          <div className="flex items-center gap-1.5">
            <span className="hidden sm:inline text-xs">{t("show")}</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                setPageSize(Number(v));
                setPage(1);
              }}
            >
              <SelectTrigger className="h-7 w-16 text-xs bg-card border-border">
                <SelectValue>{pageSize}</SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="hidden sm:inline text-xs">per page</span>
          </div>

          {/* Page navigation */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <bdi className="text-xs min-w-[4rem] text-center">
                {page} / {totalPages}
              </bdi>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Category change scope dialog */}
      <Dialog
        open={!!pendingChange}
        onOpenChange={(o) => {
          if (!o) setPendingChange(null);
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t("applyCategory")}</DialogTitle>
            <DialogDescription>
              {pendingChange && (
                <>
                  Change to{" "}
                  <span className="font-medium text-foreground">
                    {pendingChange.newCatId
                      ? (categories.find((c) => c.id === pendingChange.newCatId)?.name ??
                        "category")
                      : "Uncategorized"}
                  </span>{" "}
                  for <span className="font-mono text-foreground">{pendingChange.merchant}</span>.
                  {t("howApply")}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Button
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => applyCategoryChange(true)}
            >
              {t("alwaysThisMerchant")}
            </Button>
            <Button
              variant="outline"
              className="w-full border-border"
              onClick={() => applyCategoryChange(false)}
            >
              {t("justThisTransaction")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const SWIPE_THRESHOLD = 70;
const DELETE_WIDTH = 88;

function SwipeableTxCard({
  tx,
  amount,
  onDelete,
}: {
  tx: Transaction;
  amount: React.ReactNode;
  onDelete: () => void;
}) {
  const t = useTranslations("transactions");
  const [offset, setOffset] = useState(0);
  const startX = useRef(0);
  const dragging = useRef(false);
  const moved = useRef(false);

  function onTouchStart(e: React.TouchEvent) {
    startX.current = e.touches[0].clientX;
    dragging.current = true;
    moved.current = false;
  }

  function onTouchMove(e: React.TouchEvent) {
    if (!dragging.current) return;
    const delta = e.touches[0].clientX - startX.current;
    if (Math.abs(delta) > 5) moved.current = true;
    // Allow swiping left (negative). Start from current open state.
    const base = offset <= -DELETE_WIDTH ? -DELETE_WIDTH : 0;
    const next = Math.min(0, Math.max(-DELETE_WIDTH, base + delta));
    setOffset(next);
  }

  function onTouchEnd() {
    dragging.current = false;
    setOffset((o) => (o <= -SWIPE_THRESHOLD ? -DELETE_WIDTH : 0));
  }

  function handleTap() {
    if (moved.current || offset !== 0) {
      // If open, a tap closes it instead of navigating
      if (offset !== 0) setOffset(0);
      return;
    }
    window.location.href = `/transactions/${tx.id}`;
  }

  return (
    <div className="relative overflow-hidden bg-card">
      {/* Delete action behind the card. It is only painted once the row is
          actually being swiped: it used to rely on the card in front being
          opaque to hide it, which stopped being true for skins with
          translucent surfaces, leaving a red block across every row. */}
      <button
        aria-label={t("deleteAria")}
        onClick={onDelete}
        aria-hidden={offset === 0}
        tabIndex={offset === 0 ? -1 : 0}
        className="absolute inset-y-0 right-0 flex items-center justify-center bg-destructive text-destructive-foreground transition-opacity"
        style={{
          width: DELETE_WIDTH,
          opacity: offset === 0 ? 0 : 1,
          pointerEvents: offset === 0 ? "none" : "auto",
        }}
      >
        <Trash2 className="h-5 w-5" />
      </button>

      {/* Foreground swipeable card */}
      <div
        className="relative bg-card px-4 py-3 flex items-center justify-between gap-3"
        style={{
          transform: `translateX(${offset}px)`,
          transition: dragging.current ? "none" : "transform 0.2s ease",
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClick={handleTap}
      >
        <div className="min-w-0 flex-1">
          <p className="font-medium text-foreground truncate">{tx.merchant}</p>
          <div className="flex items-center gap-2 mt-1">
            <CategoryBadge category={tx.category_id ? tx.category : null} />
            <span className="text-xs text-muted-foreground">
              {new Date(tx.transaction_date).toLocaleDateString("en-GB", {
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
          <p className="text-xs text-muted-foreground font-mono mt-1 truncate">{tx.account}</p>
        </div>
        <div className="text-right whitespace-nowrap shrink-0">{amount}</div>
      </div>
    </div>
  );
}
