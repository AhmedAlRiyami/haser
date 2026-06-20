-- Applied via Supabase MCP 2026-06-20
-- Creates budget_alerts table for deduped per-category-per-month alerts.

CREATE TABLE IF NOT EXISTS budget_alerts (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id uuid       NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  month      text        NOT NULL,
  pct        integer     NOT NULL,
  sent_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, category_id, month)
);

ALTER TABLE budget_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own budget alerts"
  ON budget_alerts FOR SELECT
  USING (auth.uid() = user_id);
