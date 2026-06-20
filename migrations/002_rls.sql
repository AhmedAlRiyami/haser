-- Migration 002: Enable Row Level Security on all user-data tables.
--
-- The app uses the service-role client (dbAdmin) for all server-side writes,
-- so service-role bypasses these policies. These policies protect against
-- bugs in auth checks and any direct client-side Supabase queries.

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_inbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE merchant_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE installments ENABLE ROW LEVEL SECURITY;

-- Drop old policies if re-running.
DROP POLICY IF EXISTS "user_isolation" ON transactions;
DROP POLICY IF EXISTS "user_isolation" ON sms_inbox;
DROP POLICY IF EXISTS "user_isolation" ON sms_templates;
DROP POLICY IF EXISTS "user_isolation" ON merchant_rules;
DROP POLICY IF EXISTS "user_isolation" ON categories;
DROP POLICY IF EXISTS "user_isolation" ON budgets;
DROP POLICY IF EXISTS "user_isolation" ON installments;

-- Each user sees only their own rows.
CREATE POLICY "user_isolation" ON transactions
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "user_isolation" ON sms_inbox
  FOR ALL USING (user_id = auth.uid());

-- User templates are scoped; global templates (user_id IS NULL) are readable by all.
CREATE POLICY "user_isolation" ON sms_templates
  FOR ALL USING (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "user_isolation" ON merchant_rules
  FOR ALL USING (user_id = auth.uid());

-- User categories are scoped; default categories (is_default = true) are readable by all.
CREATE POLICY "user_isolation" ON categories
  FOR ALL USING (user_id = auth.uid() OR is_default = true);

CREATE POLICY "user_isolation" ON budgets
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "user_isolation" ON installments
  FOR ALL USING (user_id = auth.uid());
