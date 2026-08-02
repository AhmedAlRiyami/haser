-- Migration 005: Rename the default 'Transport' category to 'Car Fuel'.
--
-- The auto-categorizer in lib/categorize.ts maps merchant names to these
-- exact category names; its 'Transport' bucket was renamed in the same change.

UPDATE categories
SET name = 'Car Fuel'
WHERE name = 'Transport' AND is_default = true AND user_id IS NULL;
