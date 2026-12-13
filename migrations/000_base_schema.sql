-- Migration 000: Base schema for a new Supabase project.
--
-- A snapshot of the production `public` schema after every numbered migration
-- (currently 001-011): tables, constraints, indexes, row-level security
-- policies and the global default categories. Earlier tables were created
-- through Prisma and the Supabase dashboard, so the numbered migrations alone
-- cannot build a database from scratch.
--
-- On a NEW project, run this file only. The numbered migrations are the
-- history of the production database and are already included here.
-- See migrations/README.md.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------- users ----
-- One row per Supabase Auth user (id = auth.users.id, set by the app when it
-- provisions the row). The SMS API key is stored only as a SHA-256 hash.
CREATE TABLE users (
  id                   uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
  email                text,
  phone                text,
  name                 text,
  avatar_url           text,
  currency             text           NOT NULL DEFAULT 'OMR',
  created_at           timestamp(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  onboarding_completed boolean        NOT NULL DEFAULT false,
  api_key_hash         text           NOT NULL,
  is_admin             boolean        NOT NULL DEFAULT false,
  CONSTRAINT users_api_key_hash_unique UNIQUE (api_key_hash)
);
CREATE UNIQUE INDEX users_email_key ON users (email);
CREATE UNIQUE INDEX users_phone_key ON users (phone);

-- ----------------------------------------------------------- categories ----
-- user_id NULL + is_default = true marks a global default category.
CREATE TABLE categories (
  id         uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid         REFERENCES users (id) ON UPDATE CASCADE ON DELETE CASCADE,
  name       text         NOT NULL,
  icon       text,
  color      text,
  is_default boolean      NOT NULL DEFAULT false,
  created_at timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- --------------------------------------------------------- transactions ----
CREATE TABLE transactions (
  id                  uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid          NOT NULL REFERENCES users (id) ON UPDATE CASCADE ON DELETE CASCADE,
  account             text          NOT NULL,
  amount              numeric(12,3) NOT NULL,
  currency            text          NOT NULL DEFAULT 'OMR',
  merchant            text          NOT NULL,
  category_id         uuid          REFERENCES categories (id) ON UPDATE CASCADE ON DELETE SET NULL,
  type                text          NOT NULL, -- 'debit' | 'credit'
  source              text          NOT NULL DEFAULT 'api', -- 'api' | 'manual'
  note                text,
  transaction_date    timestamp(3)  NOT NULL,
  created_at          timestamp(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_recurring        boolean       NOT NULL DEFAULT false,
  recurring_group_key text,
  is_transfer         boolean       NOT NULL DEFAULT false
);
CREATE INDEX transactions_user_id_idx ON transactions (user_id);
CREATE INDEX transactions_category_id_idx ON transactions (category_id);
CREATE INDEX transactions_transaction_date_idx ON transactions (transaction_date);
CREATE INDEX transactions_recurring_group_key_idx ON transactions (recurring_group_key)
  WHERE recurring_group_key IS NOT NULL;

-- -------------------------------------------------------------- budgets ----
CREATE TABLE budgets (
  id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid          NOT NULL REFERENCES users (id) ON UPDATE CASCADE ON DELETE CASCADE,
  category_id uuid          NOT NULL REFERENCES categories (id) ON UPDATE CASCADE ON DELETE CASCADE,
  amount      numeric(12,3) NOT NULL,
  currency    text          NOT NULL DEFAULT 'OMR',
  period      text          NOT NULL DEFAULT 'monthly',
  created_at  timestamp(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX budgets_user_id_category_id_key ON budgets (user_id, category_id);

-- -------------------------------------------------------- budget_alerts ----
-- One row per category per month once a budget threshold is crossed.
CREATE TABLE budget_alerts (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  category_id uuid        NOT NULL REFERENCES categories (id) ON DELETE CASCADE,
  month       text        NOT NULL,
  pct         integer     NOT NULL,
  sent_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, category_id, month)
);

-- ------------------------------------------------------- merchant_rules ----
-- A user's own merchant -> category mapping, learned from their edits.
CREATE TABLE merchant_rules (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  merchant    text        NOT NULL,
  category_id uuid        REFERENCES categories (id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, merchant)
);
CREATE INDEX idx_merchant_rules_user ON merchant_rules (user_id);

-- --------------------------------------------------------- installments ----
CREATE TABLE installments (
  id           uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name         text          NOT NULL,
  total_amount numeric(12,3) NOT NULL CHECK (total_amount > 0),
  already_paid numeric(12,3) NOT NULL DEFAULT 0 CHECK (already_paid >= 0),
  category_id  uuid          REFERENCES categories (id) ON DELETE SET NULL,
  start_date   timestamptz   NOT NULL DEFAULT now(),
  created_at   timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_installments_user ON installments (user_id);
CREATE INDEX idx_installments_category ON installments (category_id);

-- ------------------------------------------------------------ sms_inbox ----
-- SMS messages that could not be confirmed automatically, awaiting review.
CREATE TABLE sms_inbox (
  id               uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid          NOT NULL REFERENCES users (id) ON UPDATE CASCADE ON DELETE CASCADE,
  raw_message      text,
  sender           text,
  received_at      timestamp(3),
  account          text,
  amount           numeric(12,3),
  merchant         text,
  type             text,
  transaction_date timestamp(3),
  category_id      uuid          REFERENCES categories (id) ON UPDATE CASCADE ON DELETE SET NULL,
  confidence       text          NOT NULL DEFAULT 'low',
  missing_fields   text[]        NOT NULL DEFAULT '{}',
  status           text          NOT NULL DEFAULT 'pending',
  dedup_hash       text,
  transaction_id   uuid          REFERENCES transactions (id) ON UPDATE CASCADE ON DELETE SET NULL,
  created_at       timestamp(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX sms_inbox_user_id_status_idx ON sms_inbox (user_id, status);
CREATE INDEX sms_inbox_user_id_dedup_hash_idx ON sms_inbox (user_id, dedup_hash);

-- -------------------------------------------------------- sms_templates ----
-- Saved per-sender parsing templates. user_id NULL = global (admin) template.
CREATE TABLE sms_templates (
  id           uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid         REFERENCES users (id) ON DELETE CASCADE,
  sender       text         NOT NULL,
  signature    text         NOT NULL,
  pattern      text         NOT NULL,
  default_type text,
  use_count    integer      NOT NULL DEFAULT 0,
  created_at   timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX sms_templates_user_sender_idx ON sms_templates (user_id, sender);
CREATE UNIQUE INDEX sms_templates_user_sender_signature_key
  ON sms_templates (user_id, sender, signature);

-- --------------------------------------------- notification_preferences ----
CREATE TABLE notification_preferences (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid        NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
  budget_alert_pct integer     NOT NULL DEFAULT 80,
  weekly_summary   boolean     NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now()
);

-- -------------------------------------------------------- subscriptions ----
CREATE TABLE subscriptions (
  id                     uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                uuid        NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
  plan                   text        NOT NULL DEFAULT 'free',
  status                 text        NOT NULL DEFAULT 'active',
  current_period_end     timestamptz,
  stripe_customer_id     text,
  stripe_subscription_id text,
  created_at             timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- usage ----
CREATE TABLE usage (
  user_id           uuid        PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  month             text        NOT NULL,
  transaction_count integer     NOT NULL DEFAULT 0,
  sms_count         integer     NOT NULL DEFAULT 0,
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------- row-level security ----
-- Server routes use the service-role client, which bypasses these policies.
-- Queries made with the public anon key only ever read, so users can read their
-- own rows (plus default categories and global templates) and change only rows
-- they own. The users table is read-only to them: see 011_tighten_rls_policies.sql.
ALTER TABLE users                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories               ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions             ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_alerts            ENABLE ROW LEVEL SECURITY;
ALTER TABLE merchant_rules           ENABLE ROW LEVEL SECURITY;
ALTER TABLE installments             ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_inbox                ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_templates            ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions            ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage                    ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_select_own" ON users
  FOR SELECT USING (auth.uid() = id);
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON users FROM anon, authenticated;

CREATE POLICY "read own or default categories" ON categories
  FOR SELECT USING (user_id = auth.uid() OR is_default = true);
CREATE POLICY "insert own categories" ON categories
  FOR INSERT WITH CHECK (user_id = auth.uid() AND is_default = false);
CREATE POLICY "update own categories" ON categories
  FOR UPDATE USING (user_id = auth.uid() AND is_default = false)
  WITH CHECK (user_id = auth.uid() AND is_default = false);
CREATE POLICY "delete own categories" ON categories
  FOR DELETE USING (user_id = auth.uid() AND is_default = false);
REVOKE TRUNCATE ON categories FROM anon, authenticated;

CREATE POLICY "own transactions" ON transactions
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "own budgets" ON budgets
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users see own budget alerts" ON budget_alerts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users manage own merchant rules" ON merchant_rules
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own installments" ON installments
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_isolation" ON sms_inbox
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "read own or global templates" ON sms_templates
  FOR SELECT USING (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "insert own templates" ON sms_templates
  FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "update own templates" ON sms_templates
  FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "delete own templates" ON sms_templates
  FOR DELETE USING (user_id = auth.uid());
REVOKE TRUNCATE ON sms_templates FROM anon, authenticated;

CREATE POLICY "user_isolation" ON notification_preferences
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Users see own subscription" ON subscriptions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users see own usage" ON usage
  FOR SELECT USING (auth.uid() = user_id);

-- ------------------------------------------------ default categories ----
-- Global categories shared by all users. lib/categorize.ts and the SMS route
-- look some of these up by exact name, so keep names in sync with the code.
INSERT INTO categories (name, icon, color, is_default, user_id) VALUES
  ('Food',          '🍔', '#F59E0B', true, NULL),
  ('Car Fuel',      '🚗', '#6366F1', true, NULL),
  ('Shopping',      '🛍️', '#8B5CF6', true, NULL),
  ('Bills',         '📄', '#EF4444', true, NULL),
  ('Healthcare',    '💊', '#10B981', true, NULL),
  ('Entertainment', '🎬', '#EC4899', true, NULL),
  ('Salary',        '💰', '#10B981', true, NULL),
  ('Own Accounts',  '🔁', '#0ea5e9', true, NULL),
  ('Other',         '📦', '#888888', true, NULL);
