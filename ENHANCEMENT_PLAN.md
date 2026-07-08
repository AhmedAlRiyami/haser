# Haser — Enhancement Plan

Last updated: 2026-06-20

---

## ✅ Completed

### Phase 1 — Foundation Fixes
- Removed Prisma entirely; `lib/db.ts` is now the authoritative type registry
- API keys hashed with SHA-256 (`api_key_hash`); plaintext never stored — revealed once via httpOnly cookie
- RLS enabled on all Supabase tables as a safety net
- Category seeding fixed — `resolve-category.ts` now scopes lookups to `is_default=true` only
- Installments page surfaced and added to navbar

### Phase 2 — Schema Extensions
- `is_admin` column on users
- `sms_templates.user_id` made nullable (null = admin-owned global template)
- `is_recurring` + `recurring_group_key` on transactions
- `notification_preferences` table (budget_alert_pct, weekly_summary)

### Phase 3 — Admin Portal
- `/admin` route group protected by session + `is_admin` check (proxy.ts + layout.tsx)
- Admin shell with amber accent, distinct from user dashboard
- **Overview** — platform metrics: users, transactions, SMS auto-confirm rate, inbox depth, top merchants
- **Users** — paginated list, revoke API key action
- **Categories** — create/edit/delete global default categories
- **SMS Templates** — global template library; derive from raw SMS or write regex manually; live tester
- **Inbox Monitor** — anonymized pending SMS across all users; surfaces missing parse patterns

### Phase 4 — Core Feature Enhancements
- **4.1 Global template fallback** — SMS route now tries user templates first, then admin global templates
- **4.2 Recurring detection** — `lib/recurring.ts`; fires after every transaction insert (all 3 paths);
  Recurring toggle filter on transactions page; Subscriptions card on dashboard
- **4.3 Budget alerts** — `lib/budget-alert.ts`; deduped per category per month in `budget_alerts` table;
  `lib/email.ts` stub wired and ready for Phase 6
- **4.4 Onboarding redesign** — 4-step flow: Profile & currency → API key → Shortcut guide → First budget;
  `/api/settings/profile` route added
- **4.5 Arabic / RTL** — next-intl 4.x; cookie-based locale (`HASER_LANG`); Cairo Arabic font;
  `dir="rtl"` on `<html>`; ع/EN toggle in navbar; `messages/en.json` + `messages/ar.json`

### Phase 5 — Monetization (infrastructure built, not activated)
The full subscription infrastructure is in place but **no gates are active** — all features are free for all
users until a payment decision is made.

**What is built:**
- `subscriptions` + `usage` DB tables (Supabase migration applied)
- `lib/stripe.ts`, `lib/subscription.ts`, `lib/usage.ts`
- `POST /api/billing/checkout` — Stripe Checkout session
- `POST /api/billing/portal` — Stripe billing portal (manage / cancel)
- `POST /api/billing/webhook` — handles checkout.session.completed, subscription updated/deleted
- `GET /api/billing/usage` — plan + usage stats
- `/billing` page — current plan, usage bars, upgrade button, feature list

**What is NOT done yet:**
- Stripe environment variables are not set (`STRIPE_SECRET_KEY`, `STRIPE_PRO_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`)
- No active gates — transaction limits and feature restrictions are disabled
- No Pro product/price created in Stripe dashboard

**To activate when ready:**
1. Create a Stripe account → add product "Haser Pro" with monthly price
2. Add env vars (see `.env.example`)
3. Register webhook endpoint in Stripe dashboard pointing to `/api/billing/webhook`
4. Re-add `checkAndIncrementUsage()` to transaction routes
5. Re-add `isPro()` check to export route
6. Add billing link back to navbar

---

## 🔜 Future Plans

### Notifications
Budget alerts are recorded in the `budget_alerts` table and `lib/email.ts` stubs exist.
Delivery channel is not decided yet.

Options to evaluate:
- **Push notifications** (iOS APNs / Web Push)
- **WhatsApp Business API** (Twilio / 360dialog — popular in Oman and the Gulf)
- **SMS** (Twilio / local provider)
- **In-app notification bell** (no external service)

### Phase 6 — Email (Resend) — deferred
When the notification channel is decided and Resend is chosen:
- `npm install resend`
- Add `RESEND_API_KEY` to env
- Replace `console.log` stubs in `lib/email.ts` with real Resend calls
- Budget alert emails: triggered from `lib/budget-alert.ts` when threshold crossed
- Weekly summary: Supabase Edge Function on a cron (`0 8 * * 1`) respecting `notification_preferences.weekly_summary`
- Notification preferences UI in settings

### Other future ideas
- **Thawani / OmanNet integration** — replace Stripe with a local Omani payment gateway
- **WhatsApp-based onboarding** — send the API key via WhatsApp instead of a web page
- **Transaction tagging** — free-form tags on transactions, filterable
- **Multi-account support** — track multiple bank accounts separately with custom names
- **Family / shared accounts** — one Haser account, multiple members
- **Tax year export** — accountant-friendly PDF with totals by category for the fiscal year
- **Spending forecasts** — predict end-of-month spend based on current pace


Honestly, **almost** — but a few things to sort first:

**You're ready on:**
- ✅ Core SMS parsing works (Bank Muscat format confirmed)
- ✅ Auto-confirm via global templates (admin can add patterns for all users)
- ✅ Budgets + alerts
- ✅ Recurring detection
- ✅ Admin portal (overview, users, templates, inbox monitor)
- ✅ Arabic/RTL support
- ✅ Onboarding flow
- ✅ Deployed on Vercel + Supabase

**Not ready yet:**
- ❌ **No real users tested it** — only you. The SMS parsing works for Bank Muscat but other Omani banks (BankDhofar, NBO, HSBC Oman, etc.) will have different formats and will hit the review queue the first time
- ❌ **Notifications are stubs** — budget alerts are detected and logged but never actually sent to the user (email is `console.log` only)
- ❌ **No password reset tested in production**
- ❌ **The iPhone Shortcut isn't publicly documented** — new users need clear setup instructions beyond what's in onboarding

**My honest take:**
You're ready for a **soft launch** — share with 5-10 people you know, watch the inbox monitor for SMS patterns that don't parse, add global templates for each bank format you see. Don't do a public launch until budget alerts actually notify users (otherwise the feature exists but silently does nothing).

The foundation is solid. The gap is notification delivery and real-world SMS pattern coverage.