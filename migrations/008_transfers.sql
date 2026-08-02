-- Migration 008: Transfers between the user's own accounts.
--
-- A self-transfer SMS ("debited from your A/C X and credited to your A/C Y")
-- is recorded as a debit + credit pair flagged is_transfer, in the default
-- Transfer category. Flagged rows are excluded from spending/income analytics,
-- budget progress, and budget alerts.

ALTER TABLE transactions ADD COLUMN IF NOT EXISTS is_transfer boolean NOT NULL DEFAULT false;

INSERT INTO categories (id, name, icon, color, is_default, user_id)
SELECT gen_random_uuid(), 'Transfer', '🔁', '#0ea5e9', true, NULL
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Transfer' AND is_default = true);
