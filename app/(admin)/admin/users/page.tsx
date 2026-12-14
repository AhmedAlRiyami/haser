"use client";

import { useEffect, useState, useCallback } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, ShieldOff, Inbox } from "lucide-react";
import { toast } from "sonner";

type UserRow = {
  id: string;
  email: string | null;
  name: string | null;
  is_admin: boolean;
  created_at: string;
  transaction_count: number;
  last_transaction_date: string | null;
  inbox_pending: number;
};

export default function UsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/users?page=${page}`);
    const json = await res.json();
    setUsers(json.data ?? []);
    setTotal(json.total ?? 0);
    setLoading(false);
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  async function revokeKey(userId: string, email: string | null) {
    if (
      !confirm(
        `Revoke API key for ${email ?? userId}? Their Shortcut will stop working immediately.`,
      )
    )
      return;
    setRevoking(userId);
    const res = await fetch(`/api/admin/users/${userId}/revoke-key`, { method: "POST" });
    setRevoking(null);
    if (res.ok) toast.success("API key revoked.");
    else toast.error("Failed to revoke key.");
  }

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl text-foreground">Users</h1>
        <p className="text-sm text-muted-foreground mt-1">{total} total accounts</p>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        {loading ? (
          <div className="space-y-px p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-lg bg-muted mb-2" />
            ))}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground text-xs uppercase tracking-wide">
                <th className="px-4 py-3 text-left font-medium">User</th>
                <th className="px-4 py-3 text-right font-medium hidden md:table-cell">Signed up</th>
                <th className="px-4 py-3 text-right font-medium">Transactions</th>
                <th className="px-4 py-3 text-right font-medium hidden lg:table-cell">
                  Last activity
                </th>
                <th className="px-4 py-3 text-right font-medium">Queue</th>
                <th className="px-4 py-3 w-10" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  className="border-b border-border last:border-0 hover:bg-secondary/40 transition-colors"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground truncate max-w-[200px]">
                      {u.name ?? "—"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                      {u.email ?? "—"}
                    </p>
                    {u.is_admin && (
                      <span className="inline-block text-[10px] bg-amber-500/10 text-amber-500 font-medium rounded px-1 mt-0.5">
                        admin
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground hidden md:table-cell">
                    {new Date(u.created_at).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-foreground">
                    {u.transaction_count}
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground hidden lg:table-cell">
                    {u.last_transaction_date
                      ? new Date(u.last_transaction_date).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                        })
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.inbox_pending > 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                        <Inbox className="h-3.5 w-3.5" />
                        {u.inbox_pending}
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </td>
                  <td className="px-2 py-3 text-right">
                    {!u.is_admin && (
                      <button
                        title="Revoke API key"
                        disabled={revoking === u.id}
                        onClick={() => revokeKey(u.id, u.email)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-40"
                      >
                        <ShieldOff className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-xs">
            {page} / {totalPages}
          </span>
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
  );
}
