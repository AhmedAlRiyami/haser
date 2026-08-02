-- Migration 007: transaction_date = parsed day + intake time.
--
-- Reverts 006: intake now stamps the current time-of-day onto day-only dates
-- (lib/transaction-date.ts), so ordering by transaction_date alone groups by
-- day with newest-added first — no separate day column needed.

DROP INDEX IF EXISTS idx_transactions_user_day_created;
ALTER TABLE transactions DROP COLUMN IF EXISTS transaction_day;

-- Backfill: placeholder times (12:00 from SMS body dates, 00:00 from date-only
-- manual/approve submissions) take the row's created_at time; day unchanged.
UPDATE transactions
SET transaction_date = transaction_date::date + date_trunc('minute', created_at)::time
WHERE transaction_date::time IN ('12:00:00', '00:00:00');
