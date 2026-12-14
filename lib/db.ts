/**
 * Data access layer using Supabase JS client.
 * Authoritative type registry for all DB tables. See migrations/000_base_schema.sql for the full schema.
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
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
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
        { auth: { autoRefreshToken: false, persistSession: false } },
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
  api_key_hash: string;
  onboarding_completed: boolean;
  is_admin: boolean;
  created_at: string;
};

export type MerchantRule = {
  id: string;
  user_id: string;
  merchant: string;
  category_id: string;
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
  source: "api" | "manual" | "sms";
  note: string | null;
  is_recurring: boolean;
  is_transfer: boolean;
  recurring_group_key: string | null;
  transaction_date: string;
  created_at: string;
  category?: Category | null;
};

export type NotificationPreference = {
  id: string;
  user_id: string;
  budget_alert_pct: number;
  weekly_summary: boolean;
  created_at: string;
};

export type SmsInbox = {
  id: string;
  user_id: string;
  raw_message: string | null; // null once purged (after approve/discard)
  sender: string | null;
  received_at: string | null;
  account: string | null;
  amount: number | null;
  merchant: string | null;
  type: "debit" | "credit" | null;
  transaction_date: string | null;
  category_id: string | null;
  confidence: "high" | "low";
  missing_fields: string[];
  status: "pending" | "approved" | "discarded";
  dedup_hash: string | null;
  transaction_id: string | null;
  created_at: string;
  category?: Category | null;
};

export type SmsTemplate = {
  id: string;
  user_id: string | null; // null = global/admin-owned template
  sender: string;
  signature: string;
  pattern: string;
  default_type: "debit" | "credit" | null;
  use_count: number;
  created_at: string;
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
