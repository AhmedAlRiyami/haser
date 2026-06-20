-- Migration 003: Seed global default categories (is_default = true, user_id = NULL).
--
-- These are shared across all users. The auto-categorizer in lib/categorize.ts
-- maps merchant names to these exact category names. Adding or renaming a row
-- here requires a matching update in categorize.ts.

INSERT INTO categories (id, name, icon, color, is_default, user_id) VALUES
  (gen_random_uuid(), 'Food',          '🍔', '#f97316', true, NULL),
  (gen_random_uuid(), 'Transport',     '🚗', '#3b82f6', true, NULL),
  (gen_random_uuid(), 'Shopping',      '🛍️', '#8b5cf6', true, NULL),
  (gen_random_uuid(), 'Bills',         '📄', '#6b7280', true, NULL),
  (gen_random_uuid(), 'Healthcare',    '🏥', '#ef4444', true, NULL),
  (gen_random_uuid(), 'Entertainment', '🎬', '#ec4899', true, NULL),
  (gen_random_uuid(), 'Salary',        '💰', '#22c55e', true, NULL),
  (gen_random_uuid(), 'Other',         '📦', '#94a3b8', true, NULL)
ON CONFLICT DO NOTHING;

-- Phase 2 prep: Make user_id nullable on sms_templates so global templates
-- (admin-owned, user_id = NULL) can coexist with per-user templates.
ALTER TABLE sms_templates ALTER COLUMN user_id DROP NOT NULL;
