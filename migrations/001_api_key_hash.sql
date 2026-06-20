-- Migration 001: Replace plaintext api_key with a SHA-256 hash.
--
-- Run this in Supabase SQL Editor BEFORE deploying the updated app code.
-- Requires the pgcrypto extension (enabled by default on Supabase).

-- Step 1: Add the hash column.
ALTER TABLE users ADD COLUMN IF NOT EXISTS api_key_hash text;

-- Step 2: Backfill from the existing plaintext column.
--         encode(digest(value, 'sha256'), 'hex') is identical to
--         crypto.createHash('sha256').update(value).digest('hex') in Node.js.
UPDATE users SET api_key_hash = encode(digest(api_key, 'sha256'), 'hex')
WHERE api_key_hash IS NULL;

-- Step 3: Make it required and unique.
ALTER TABLE users ALTER COLUMN api_key_hash SET NOT NULL;
ALTER TABLE users ADD CONSTRAINT users_api_key_hash_unique UNIQUE (api_key_hash);

-- Step 4: Drop the plaintext column.
ALTER TABLE users DROP COLUMN api_key;

-- Step 5 (Phase 2 prep): Admin flag and onboarding_completed (add if not already present).
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false;

-- Grant yourself admin access.
-- Replace with your actual email.
UPDATE users SET is_admin = true WHERE email = 'ahmed.alriyami1000@gmail.com';
