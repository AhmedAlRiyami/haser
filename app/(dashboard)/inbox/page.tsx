"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import type { SmsInbox, Category } from "@/lib/db";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, CheckCheck, Trash2, Inbox as InboxIcon, AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { notifyInboxChanged } from "@/lib/inbox-events";
import { useCurrency } from "@/lib/hooks/use-currency";
import { CURRENCIES } from "@/lib/currency";
import { detectCurrency } from "@/lib/sms-parse";
import { useCategoryName } from "@/lib/hooks/use-category-name";

// Local editable copy of a queued item's fields.
type Draft = {
  merchant: string;
  amount: string;
  type: "debit" | "credit";
  account: string;
  date: string; // YYYY-MM-DD
  category_id: string; // "none" or a uuid
  currency: string; // ISO code, or "" to accept the user's own
};

// Card label: the sender if the message carried one, otherwise the time it
// was received (always available) — avoids a meaningless "Unknown sender".
function cardLabel(item: SmsInbox): string {
  if (item.sender) return item.sender;
  const ts = item.received_at ?? item.created_at;
  return new Date(ts).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// A draft that can be approved as-is (same rules as the per-item approve).
function draftReady(d: Draft): boolean {
  return !!d.merchant.trim() && Number(d.amount) > 0 && !!d.account.trim();
}

function toDraft(item: SmsInbox): Draft {
  return {
    merchant: item.merchant ?? "",
    amount: item.amount != null ? String(item.amount) : "",
    type: item.type ?? "debit",
    account: item.account ?? "",
    date: (item.transaction_date ?? new Date().toISOString()).slice(0, 10),
    category_id: item.category_id ?? "none",
    // Read from the message itself (the queue stores no currency column).
    // Blank when it named none — the server then records the user's own,
    // which is what every row did before the parser read tokens.
    currency: (item.raw_message ? detectCurrency(item.raw_message) : null) ?? "",
  };
}

export default function InboxPage() {
  const t = useTranslations("inbox");
  const catName = useCategoryName();
  // missing_fields holds parser identifiers ("merchant"), so each needs its
  // own label rather than being printed raw.
  const fieldLabel = (f: string) =>
    (
      ({
        amount: t("fieldAmount"),
        merchant: t("fieldMerchant"),
        account: t("fieldAccount"),
        type: t("fieldType"),
      }) as Record<string, string>
    )[f] ?? f;
  const [items, setItems] = useState<SmsInbox[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [bulk, setBulk] = useState<"approve" | "discard" | null>(null);
  const { currency: userCurrency } = useCurrency();

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/inbox");
    const json = await res.json();
    const list: SmsInbox[] = json.data ?? [];
    setItems(list);
    setDrafts(Object.fromEntries(list.map((i) => [i.id, toDraft(i)])));
    setLoading(false);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("categories")
      .select("*")
      .order("name")
      .then(({ data }) => {
        setCategories(data ?? []);
      });
    load();
  }, [load]);

  function patchDraft(id: string, patch: Partial<Draft>) {
    setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    // Tell the navbar badge: this page never changes the pathname, so nothing
    // else would prompt it to recount.
    notifyInboxChanged();
  }

  // Shared with bulk approve — sends the PATCH, returns whether it succeeded.
  async function approveRequest(itemId: string, d: Draft): Promise<boolean> {
    const res = await fetch(`/api/inbox/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        merchant: d.merchant.trim(),
        amount: Number(d.amount),
        type: d.type,
        account: d.account.trim(),
        date: d.date,
        category_id: d.category_id === "none" ? null : d.category_id,
        ...(d.currency ? { currency: d.currency } : {}),
      }),
    });
    if (res.ok) removeItem(itemId);
    return res.ok;
  }

  async function approve(item: SmsInbox) {
    const d = drafts[item.id];
    if (!d.merchant.trim()) return toast.error(t("merchantRequired"));
    const amount = Number(d.amount);
    if (!amount || amount <= 0) return toast.error(t("amountInvalid"));
    if (!d.account.trim()) return toast.error(t("accountRequired"));

    setBusy(item.id);
    const ok = await approveRequest(item.id, d);
    setBusy(null);
    if (!ok) return toast.error(t("approveFailed"));
    toast.success(t("added"));
  }

  async function discard(id: string) {
    setBusy(id);
    const res = await fetch(`/api/inbox/${id}`, { method: "DELETE" });
    setBusy(null);
    if (!res.ok) return toast.error(t("discardFailed"));
    removeItem(id);
  }

  // Approve every item whose draft is complete; skip the rest. Sequential so
  // each approval's template learning/dedup lands before the next one runs.
  async function approveAllReady() {
    const ready = items.filter((i) => drafts[i.id] && draftReady(drafts[i.id]));
    const skipped = items.length - ready.length;
    if (ready.length === 0) return;

    setBulk("approve");
    let ok = 0;
    let failed = 0;
    for (const item of ready) {
      if (await approveRequest(item.id, drafts[item.id])) ok++;
      else failed++;
    }
    setBulk(null);

    if (failed > 0) toast.error(`${failed} couldn't be approved`);
    if (ok > 0) {
      toast.success(
        skipped > 0
          ? `${ok} added, ${skipped} left for review (missing fields)`
          : `${ok} transaction${ok === 1 ? "" : "s"} added`,
      );
    }
  }

  async function discardAll() {
    if (!window.confirm(`Discard all ${items.length} pending messages? This can't be undone.`))
      return;

    setBulk("discard");
    let failed = 0;
    for (const item of items) {
      const res = await fetch(`/api/inbox/${item.id}`, { method: "DELETE" });
      if (res.ok) removeItem(item.id);
      else failed++;
    }
    setBulk(null);
    if (failed > 0) toast.error(`${failed} couldn't be discarded`);
    else toast.success(t("cleared"));
  }

  const readyCount = items.filter((i) => drafts[i.id] && draftReady(drafts[i.id])).length;

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl text-foreground">{t("title")}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t("subtitle")}</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-2xl bg-muted" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground rounded-2xl border border-border bg-card">
          <InboxIcon className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">{t("allCaughtUp")}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Bulk actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">
              {t("pendingSummary", { pending: items.length, ready: readyCount })}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                disabled={bulk !== null || busy !== null || readyCount === 0}
                onClick={approveAllReady}
              >
                <CheckCheck className="h-4 w-4 me-1" />
                {bulk === "approve" ? t("approving") : t("approveAllReady", { count: readyCount })}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-border"
                disabled={bulk !== null || busy !== null}
                onClick={discardAll}
              >
                <Trash2 className="h-4 w-4 me-1" />
                {bulk === "discard" ? t("discarding") : t("discardAll")}
              </Button>
            </div>
          </div>

          {items.map((item) => {
            const d = drafts[item.id];
            if (!d) return null;
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-border bg-card shadow-soft overflow-hidden"
              >
                {/* Raw SMS */}
                <div className="px-4 py-3 bg-secondary/50 border-b border-border">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span dir="auto" className="text-xs font-medium text-muted-foreground">
                      {cardLabel(item)}
                    </span>
                    {item.missing_fields.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs text-warning">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {t("checkFields", {
                          fields: item.missing_fields.map(fieldLabel).join("، "),
                        })}
                      </span>
                    )}
                  </div>
                  <p dir="auto" className="text-sm text-foreground whitespace-pre-wrap break-words">
                    {item.raw_message}
                  </p>
                </div>

                {/* Editable draft */}
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>{t("merchantLabel")}</Label>
                    <Input
                      value={d.merchant}
                      onChange={(e) => patchDraft(item.id, { merchant: e.target.value })}
                      placeholder={t("merchantPlaceholder")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t("amountLabel")}</Label>
                    <Input
                      inputMode="decimal"
                      value={d.amount}
                      onChange={(e) => patchDraft(item.id, { amount: e.target.value })}
                      placeholder={t("amountPlaceholder")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t("currencyLabel")}</Label>
                    <Select
                      value={d.currency || userCurrency}
                      onValueChange={(v) => {
                        if (v) patchDraft(item.id, { currency: v });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue>{d.currency || userCurrency}</SelectValue>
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

                  <div className="space-y-1.5">
                    <Label>{t("typeLabel")}</Label>
                    <Select
                      value={d.type}
                      onValueChange={(v) => {
                        if (v) patchDraft(item.id, { type: v as "debit" | "credit" });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue>
                          {d.type === "debit" ? t("debitLabel") : t("creditLabel")}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        <SelectItem value="debit">{t("debitLabel")}</SelectItem>
                        <SelectItem value="credit">{t("creditLabel")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t("accountLabel")}</Label>
                    <Input
                      value={d.account}
                      onChange={(e) => patchDraft(item.id, { account: e.target.value })}
                      placeholder={t("accountPlaceholder")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t("dateLabel")}</Label>
                    <Input
                      type="date"
                      value={d.date}
                      onChange={(e) => patchDraft(item.id, { date: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>{t("categoryLabel")}</Label>
                    <Select
                      value={d.category_id}
                      onValueChange={(v) => {
                        if (v) patchDraft(item.id, { category_id: v });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue>
                          {d.category_id === "none"
                            ? `📦 ${t("uncategorized")}`
                            : (() => {
                                const c = categories.find((c) => c.id === d.category_id);
                                return c ? `${c.icon} ${catName(c.name)}` : t("selectPlaceholder");
                              })()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        <SelectItem value="none">📦 {t("uncategorized")}</SelectItem>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.icon} {catName(c.name)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Actions */}
                <div className="px-4 pb-4 flex gap-2">
                  <Button
                    className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
                    disabled={busy === item.id || bulk !== null}
                    onClick={() => approve(item)}
                  >
                    <Check className="h-4 w-4 me-1" /> {t("approveLabel")}
                  </Button>
                  <Button
                    variant="outline"
                    className="border-border"
                    aria-label={t("discardLabel")}
                    disabled={busy === item.id || bulk !== null}
                    onClick={() => discard(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
