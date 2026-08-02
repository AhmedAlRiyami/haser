-- Migration 010: Empty-string emails/phones break provisioning.
--
-- users.email and users.phone have unique indexes. Supabase auth reports a
-- missing phone as "" (not null), so provisioning a second empty-phone user
-- hit "duplicate key value violates unique constraint users_phone_key" and
-- the user ended up with no row (and no API key). NULLs never collide;
-- the provisioning routes now coerce "" to null before inserting.

UPDATE users SET phone = NULL WHERE phone = '';
UPDATE users SET email = NULL WHERE email = '';
