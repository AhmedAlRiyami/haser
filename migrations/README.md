# Database migrations

Plain SQL files for the Supabase Postgres database, numbered in the order they run.
There is no migration runner: apply them in the Supabase SQL Editor (or with `psql`).

| File                                     | What it does                                                                                       |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `000_base_schema.sql`                    | Full current schema: tables, constraints, indexes, row-level security policies, default categories |
| `001_api_key_hash.sql`                   | Replaces the plaintext API key with a SHA-256 hash; adds the admin and onboarding flags            |
| `002_rls.sql`                            | Enables row-level security on the user-data tables                                                 |
| `003_default_categories.sql`             | Seeds the global default categories                                                                |
| `004_budget_alerts.sql`                  | Adds the `budget_alerts` table                                                                     |
| `005_rename_transport_to_car_fuel.sql`   | Renames the default "Transport" category to "Car Fuel"                                             |
| `006_transaction_day.sql`                | Adds a day-level sort column (reverted by 007)                                                     |
| `007_transaction_date_intake_time.sql`   | Drops that column and backfills placeholder times                                                  |
| `008_transfers.sql`                      | Adds `is_transfer` for moves between the user's own accounts                                       |
| `009_rename_transfer_own_accounts.sql`   | Renames the "Transfer" category to "Own Accounts"                                                  |
| `010_normalize_empty_contact_fields.sql` | Turns empty-string emails and phones into `NULL`                                                   |
| `011_tighten_rls_policies.sql`           | Makes `users` read-only to clients and stops users changing default categories or global templates |

## Setting up a new Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the contents of `000_base_schema.sql` and run it.
3. Do **not** run the numbered migrations on a new project. They record how the original
   database evolved and are already included in `000`. Some of them (for example `001`)
   expect columns that no longer exist.
4. Under **Authentication**, enable the Email provider (and Google if you want Google
   sign-in), and add `http://localhost:3000/api/auth/callback` to the allowed redirect URLs.
5. Copy the project URL, anon key and service-role key from **Project Settings → API**
   into `.env.local` (see `.env.example`).
6. Sign up in the app once, then make yourself an admin:

   ```sql
   UPDATE users SET is_admin = true WHERE email = 'you@example.com';
   ```

## Adding a migration

Create the next number (`012_short_description.sql`), start it with a comment saying what
it changes and why, and prefer idempotent statements (`IF NOT EXISTS`, `IF EXISTS`). Keep
`000_base_schema.sql` as the full picture: when a migration changes the schema, update `000`
in the same commit so a new project still only needs `000`.
