-- Migration 011: Close write holes in the row-level security policies.
--
-- The app performs every write on the server with the service-role client,
-- which bypasses RLS. Queries made with the public anon key (from the browser,
-- with or without a session) only ever read. The previous policies allowed
-- more than that:
--   - users: "own user row" (FOR ALL) let a signed-in user update their own
--     row, including is_admin, and "users_insert_trigger" let anyone insert
--     rows. The trigger it was written for no longer exists.
--   - categories: FOR ALL USING (... OR is_default) let any user delete or
--     take over the global default categories.
--   - sms_templates: FOR ALL USING (... OR user_id IS NULL), with no
--     WITH CHECK, let any user rewrite or delete the global templates.
--
-- After this migration, users can read their own users row and nothing else
-- on that table, can read default categories and global templates, and can
-- only change rows they own.

-- ---------------------------------------------------------------- users ----
DROP POLICY IF EXISTS "own user row" ON users;
DROP POLICY IF EXISTS "users_insert_trigger" ON users;
DROP POLICY IF EXISTS "users_update_own" ON users;
-- "users_select_own" (SELECT USING auth.uid() = id) stays.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON users FROM anon, authenticated;

-- ----------------------------------------------------------- categories ----
DROP POLICY IF EXISTS "own or global categories" ON categories;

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

-- -------------------------------------------------------- sms_templates ----
DROP POLICY IF EXISTS "user_isolation" ON sms_templates;

CREATE POLICY "read own or global templates" ON sms_templates
  FOR SELECT USING (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "insert own templates" ON sms_templates
  FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "update own templates" ON sms_templates
  FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "delete own templates" ON sms_templates
  FOR DELETE USING (user_id = auth.uid());

REVOKE TRUNCATE ON sms_templates FROM anon, authenticated;
