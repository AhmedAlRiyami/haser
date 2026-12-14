# Haser (حصر)

A bilingual (Arabic/English) personal finance tracker that turns bank SMS messages into categorized transactions.

An iPhone Shortcut forwards each bank SMS to Haser. A parsing pipeline (saved templates, then a regex parser, then a small local AI model) extracts the amount, merchant, account, date and type. Clear messages become transactions automatically, and unclear ones wait in a review inbox.

**Live demo:** [haser.vercel.app](https://haser.vercel.app). Sign up with email or Google. There is no shared demo account; a new account starts empty until you add transactions or connect the Shortcut.

![CI](https://github.com/AhmedAlRiyami/haser/actions/workflows/ci.yml/badge.svg)

## Features

- **SMS capture from iPhone.** A personal automation in the Shortcuts app posts every bank SMS to `POST /api/transactions/sms`, authenticated with a per-user API key. Onboarding includes a step-by-step setup guide with screenshots and a video.
- **SMS parsing pipeline.** Saved per-bank templates, a regex parser tuned for Gulf bank formats (Arabic and English), and a local AI fallback. See [How the SMS pipeline works](#how-the-sms-pipeline-works).
- **Review inbox.** Messages with missing fields wait for review. Approving one fills in the gaps and saves a template, so the next message in that format is confirmed automatically.
- **Transactions.** Search and filter by type, category, account and recurring status. Add, edit and delete transactions manually.
- **Categories.** Global default categories plus your own. An "always for this merchant" option saves a rule and re-tags past transactions.
- **Budgets and alerts.** Monthly limits per category with progress bars. Crossing the alert threshold is recorded once per category per month.
- **Recurring payments.** A charge is flagged as recurring when the same merchant and account charged within ±10% in two or more earlier months. Recurring charges are grouped on the dashboard.
- **Installments.** Track a total amount and how much has been paid so far.
- **Own-account transfers.** A transfer between two of your accounts is recorded as a linked debit and credit pair and left out of spending, income and budgets.
- **Dashboard.** Monthly spending chart, category breakdown, budget progress and recurring charges.
- **Export.** Download transactions as CSV or PDF for a date range.
- **Admin panel.** Platform metrics, user list with API key revocation, global categories, a global SMS template library with a live tester, and an anonymized inbox monitor.
- **Subscriptions (Stripe).** Checkout, customer portal, webhook handling and usage tracking are built. No plan limits are enforced yet.
- **Arabic and English.** Arabic by default, full right-to-left layout, and a language toggle.
- **Themes.** Light, dark or system mode, combined with eight colour skins.

## How the SMS pipeline works

```mermaid
flowchart LR
    SMS["Bank SMS"] --> SC["iPhone Shortcut"]
    SC -->|"POST + API key"| T{"Saved template<br/>matches?"}
    T -->|yes| OK["Transaction saved"]
    T -->|no| R["Regex parser"]
    R -->|all fields found| OK
    R -->|gaps| AI["Local AI fallback<br/>Qwen2.5-0.5B-Instruct (q4)<br/>Transformers.js + ONNX Runtime"]
    AI -->|all fields found| OK
    AI -->|"still missing,<br/>or timeout → null"| IN["Review inbox"]
    IN -->|"approve"| OK
    IN -.->|"learns a template"| T
```

1. **Templates.** The user's own templates are tried first, then global templates maintained by an admin. A match for an account the user already has is saved right away.
2. **Regex parser** ([`lib/sms-parse.ts`](lib/sms-parse.ts)). This step reads the amount, currency, merchant, masked account, date and debit/credit type from Arabic and English messages.
3. **Local AI fallback** ([`lib/ai-extract.ts`](lib/ai-extract.ts)). If the regex parser leaves gaps, a quantized Qwen2.5-0.5B-Instruct model runs in-process through Transformers.js and ONNX Runtime. There is no paid API and no API key. It only fills missing fields, so regex results always win. On any error or timeout it returns `null` and the message moves on.
4. **Review inbox.** Anything still incomplete is queued for the user, and duplicate messages are dropped.

Transfers between the user's own accounts are detected before step 1.

## Tech stack

| Area                 | Technology                                                    |
| -------------------- | ------------------------------------------------------------- |
| Framework            | Next.js 16 (App Router, Turbopack), React 19                  |
| Language             | TypeScript 5                                                  |
| Styling              | Tailwind CSS v4, Base UI, shadcn/ui                           |
| Database and auth    | Supabase: Postgres, Auth, row-level security                  |
| Validation           | Zod 4                                                         |
| Internationalization | next-intl 4                                                   |
| Charts               | Recharts 3                                                    |
| Payments             | Stripe                                                        |
| Local AI             | Transformers.js 4 (`@huggingface/transformers`), ONNX Runtime |
| Hosting              | Vercel                                                        |

## Project structure

```
haser/
├── app/
│   ├── (admin)/admin/   Admin panel: overview, users, categories, SMS templates, inbox monitor
│   ├── (auth)/          Login, email verification, password reset
│   ├── (dashboard)/     Signed-in app: dashboard, transactions, inbox, budgets, settings, ...
│   ├── api/             Route handlers: SMS webhook, CRUD, analytics, billing, admin, export
│   └── page.tsx         Landing page
├── components/          UI primitives, charts, theme, layout and feature components
├── lib/                 SMS parsing, local AI extraction, Supabase clients, domain logic
├── i18n/, messages/     next-intl setup and the English and Arabic translations
├── migrations/          SQL schema and migrations (see migrations/README.md)
├── scripts/             Parser smoke tests and the theme contrast audit
├── docs/                Design system notes and the enhancement plan
├── public/              Shortcut setup images and video
└── proxy.ts             Session refresh and auth gate for protected pages
```

## Security

- **Hashed API keys.** SMS API keys are random 256-bit tokens stored only as SHA-256 hashes. The key is shown once when it is created.
- **Key regeneration and revocation.** Users can regenerate their key at any time, which invalidates the old one, and admins can revoke a user's key.
- **Row-level security.** RLS is enabled on every table. With the public anon key a user can read only their own rows (plus shared defaults) and change only rows they own; the `users` table, which holds the admin flag, is read-only. All writes go through server routes using the service-role key, which is never sent to the browser.
- **Input validation.** Request bodies are validated with Zod schemas before they reach the database.
- **Route protection.** `proxy.ts` redirects signed-out visitors away from app pages, and every `/api/admin/*` route checks the admin flag.

## Getting started

### Prerequisites

- Node.js 20.9 or later, and npm
- A [Supabase](https://supabase.com) project (the free tier is enough)
- Optional: a Stripe account (only for the billing pages)

### Setup

```bash
git clone https://github.com/AhmedAlRiyami/haser.git
cd haser
npm install
cp .env.example .env.local
```

1. Fill in `.env.local` with your Supabase project URL and keys.
2. Set up the database by following [`migrations/README.md`](migrations/README.md): run `000_base_schema.sql` in the Supabase SQL Editor and enable the Email auth provider.
3. Start the dev server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000), sign up, and follow onboarding to get your API key.

The first SMS that reaches the AI fallback downloads the model (about 300 MB) into a local cache.

### Scripts

| Command                                   | What it does                   |
| ----------------------------------------- | ------------------------------ |
| `npm run dev`                             | Start the dev server           |
| `npm run build` / `npm start`             | Production build and server    |
| `npm run lint`                            | ESLint                         |
| `npm run typecheck`                       | TypeScript, no emit            |
| `npm run format` / `npm run format:check` | Prettier                       |
| `npx tsx scripts/test-sms-parse.ts`       | Regex parser smoke test        |
| `npx tsx scripts/test-ai-extract.ts`      | Local AI extraction smoke test |

## Environment variables

| Name                            | Purpose                                                    |
| ------------------------------- | ---------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase project URL                                       |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anon key, used in the browser              |
| `SUPABASE_SERVICE_ROLE_KEY`     | Supabase service-role key, server only                     |
| `NEXT_PUBLIC_APP_URL`           | Public base URL, used for redirects and Stripe return URLs |
| `STRIPE_SECRET_KEY`             | Stripe secret key (billing only)                           |
| `STRIPE_WEBHOOK_SECRET`         | Stripe webhook signing secret (billing only)               |
| `STRIPE_PRO_PRICE_ID`           | Stripe price ID of the Pro plan (billing only)             |
| `SMS_AI_MODEL`                  | Optional: override the local extraction model              |
| `SMS_AI_PROMPT`                 | Optional: extra guidance for the extraction prompt         |

## Roadmap

From the [enhancement plan](docs/ENHANCEMENT_PLAN.md):

- Deliver budget alerts and a weekly summary (channel still undecided: email through Resend, push, WhatsApp or in-app)
- Turn on subscription limits and the Pro plan, possibly through a local Omani payment gateway
- Support several bank accounts with custom names
- Forecast end-of-month spending from the current pace
- Accountant-friendly tax-year PDF export

## Author

**Ahmed Al Riyami**: [LinkedIn](https://www.linkedin.com/in/ahmdalriyami) · [GitHub](https://github.com/AhmedAlRiyami)

## License

[MIT](LICENSE)
