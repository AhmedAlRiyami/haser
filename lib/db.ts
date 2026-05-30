/**
 * Data access layer using Supabase JS client.
 * Mirrors the Prisma schema types. Use this for all DB reads/writes.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

/** Anon client — respects RLS, uses user session */
export const db = createClient(url, anonKey);

/** Service-role client — bypasses RLS, server-side only */
export const dbAdmin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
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
