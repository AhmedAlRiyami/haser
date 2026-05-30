/**
 * Data access layer using Supabase JS client.
 * Mirrors the Prisma schema types. Use this for all DB reads/writes.
 */
import { createClient, SupabaseClient } from "@supabase/supabase-js";

let _db: SupabaseClient | null = null;
let _dbAdmin: SupabaseClient | null = null;

/** Anon client — respects RLS, uses user session */
export const db = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    if (!_db) {
      _db = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
    }
    const val = (_db as unknown as Record<string | symbol, unknown>)[prop];
    return typeof val === "function" ? val.bind(_db) : val;
  },
});

/** Service-role client — bypasses RLS, server-side only */
export const dbAdmin = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    if (!_dbAdmin) {
      _dbAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { auth: { autoRefreshToken: false, persistSession: false } }
      );
    }
    const val = (_dbAdmin as unknown as Record<string | symbol, unknown>)[prop];
    return typeof val === "function" ? val.bind(_dbAdmin) : val;
  },
});

// ─── Types ────────────────────────────────────────────────────────────────────

export type User = {
  id: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  avatar_url: string | null;
  currency: string;
  api_key: string;
  created_at: string;
};

export type Category = {
  id: string;
  user_id: string | null;
  name: string;
  icon: string | null;
  color: string | null;
  is_default: boolean;
  created_at: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  account: string;
  amount: number;
  currency: string;
  merchant: string;
  category_id: string | null;
  type: "debit" | "credit";
  available_balance: number | null;
  source: "api" | "manual";
  note: string | null;
  transaction_date: string;
  created_at: string;
  category?: Category | null;
};

export type Budget = {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  currency: string;
  period: string;
  created_at: string;
  category?: Category | null;
};
