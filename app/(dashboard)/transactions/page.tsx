"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import type { Transaction, Category } from "@/lib/db";
import { CategoryBadge } from "@/components/transactions/category-badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { useCurrency } from "@/lib/hooks/use-currency";

const PAGE_SIZE = 20;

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
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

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
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (search) params.set("search", search);
    if (type !== "all") params.set("type", type);
    if (categoryId !== "all") params.set("category_id", categoryId);
    if (account !== "all") params.set("account", account);

    const res = await fetch(`/api/transactions?${params}`);
    const json = await res.json();
    setTransactions(json.data ?? []);
    setTotal(json.total ?? 0);
    setLoading(false);
  }, [page, search, type, categoryId, account]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const { fmt } = useCurrency();

  async function updateCategory(txId: string, newCatId: string | null) {
    // Optimistic update
    setTransactions((prev) =>
      prev.map((t) =>
        t.id === txId
          ? { ...t, category_id: newCatId, category: newCatId ? (categories.find((c) => c.id === newCatId) ?? null) : null }
          : t
      )
    );
    await fetch(`/api/transactions/${txId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category_id: newCatId }),
    });
  }

  function formatAmount(tx: Transaction) {
    const sign = tx.type === "credit" ? "+" : "-";
    const color = tx.type === "credit" ? "text-success" : "text-foreground";
    return (
      <span className={`font-mono ${color}`}>
        {sign}{fmt(Number(tx.amount), { decimals: 3 })}
      </span>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-foreground">Transactions</h1>
        <Link href="/transactions/new">
          <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="h-4 w-4 mr-1" /> Add
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9 bg-card border-border"
            placeholder="Search merchant…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { setSearch(searchInput); setPage(1); } }}
          />
        </div>

        <Select value={type} onValueChange={(v) => { if (v) { setType(v); setPage(1); } }}>
          <SelectTrigger className="w-36 bg-card border-border">
            <span className="text-sm text-muted-foreground mr-1">Type:</span>
            <SelectValue>{type === "all" ? "All" : type === "debit" ? "Debit" : "Credit"}</SelectValue>
          </SelectTrigger>
          <SelectContent className="bg-card border-border">
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="debit">Debit</SelectItem>
            <SelectItem value="credit">Credit</SelectItem>
          </SelectContent>
        </Select>

        <Select value={categoryId} onValueChange={(v) => { if (v) { setCategoryId(v); setPage(1); } }}>
          <SelectTrigger className="w-44 bg-card border-border">
            <span className="text-sm text-muted-foreground mr-1">Category:</span>
            <SelectValue>{categoryId === "all" ? "All" : (categories.find((c) => c.id === categoryId)?.name ?? "—")}</SelectValue>
          </SelectTrigger>
          <SelectContent className="bg-card border-border">
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={account} onValueChange={(v) => { if (v) { setAccount(v); setPage(1); } }}>
          <SelectTrigger className="w-52 bg-card border-border">
            <span className="text-sm text-muted-foreground mr-1">Account:</span>
            <SelectValue>{account === "all" ? "All" : <span className="font-mono text-xs">{account}</span>}</SelectValue>
          </SelectTrigger>
          <SelectContent className="bg-card border-border">
            <SelectItem value="all">All accounts</SelectItem>
            {accounts.map((a) => (
              <SelectItem key={a} value={a}>
                <span className="font-mono text-xs">{a}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
            <p className="text-sm">No transactions match your filters.</p>
            {(search || type !== "all" || categoryId !== "all") && (
              <button
                className="text-primary text-sm mt-2 hover:underline"
                onClick={() => { setSearch(""); setSearchInput(""); setType("all"); setCategoryId("all"); setPage(1); }}
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <table className="w-full text-sm table-fixed">
            <thead>
              <tr className="border-b border-border text-muted-foreground text-xs uppercase tracking-wide">
                <th className="px-4 py-3 text-left font-medium w-full">Merchant</th>
                <th className="px-4 py-3 text-left font-medium hidden sm:table-cell w-32">Category</th>
                <th className="px-4 py-3 text-right font-medium w-28 sm:w-32">Amount</th>
                <th className="px-4 py-3 text-right font-medium hidden md:table-cell w-24">Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr
                  key={tx.id}
                  className="border-b border-border last:border-0 hover:bg-secondary/60 transition-colors cursor-pointer"
                  onClick={() => window.location.href = `/transactions/${tx.id}`}
                >
                  <td className="px-4 py-3 overflow-hidden">
                    <p className="font-medium text-foreground truncate">{tx.merchant}</p>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5 truncate">{tx.account}</p>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell" onClick={(e) => e.stopPropagation()}>
                    <Select
                      value={tx.category_id ?? "none"}
                      onValueChange={(v) => { if (v) updateCategory(tx.id, v === "none" ? null : v); }}
                    >
                      <SelectTrigger className="h-auto w-auto gap-1 border-0 bg-transparent p-0 shadow-none hover:opacity-80 focus:ring-0 [&>svg]:opacity-50">
                        <SelectValue>
                          <CategoryBadge category={tx.category_id ? tx.category : null} />
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        <SelectItem value="none">📦 Uncategorized</SelectItem>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">{formatAmount(tx)}</td>
                  <td className="px-4 py-3 text-right text-muted-foreground hidden md:table-cell whitespace-nowrap">
                    {new Date(tx.transaction_date).toLocaleDateString("en-GB", { month: "short", day: "numeric" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{total} transactions</span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span>Page {page} of {totalPages}</span>
            <Button variant="ghost" size="icon" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
