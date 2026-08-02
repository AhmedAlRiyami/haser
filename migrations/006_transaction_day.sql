-- Migration 006: Day-level sort key for transaction lists.
--
-- transaction_date mixes real times with a 12:00 placeholder (used when the
-- SMS body only carries a date), so ordering by it scrambles same-day rows.
-- Lists instead order by calendar day, then created_at (time added). PostgREST
-- can't order by an expression, hence the stored generated column.

ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS transaction_day date
  GENERATED ALWAYS AS ((transaction_date)::date) STORED;

CREATE INDEX IF NOT EXISTS idx_transactions_user_day_created
  ON transactions (user_id, transaction_day DESC, created_at DESC);
