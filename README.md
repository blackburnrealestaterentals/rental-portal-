# Blackburn Realty — Tenant Portal & Owner Dashboard

**Status:** Scaffold complete, ready for Supabase + Stripe setup before first deploy.
**Owner:** Ethan Blackburn · blackburnpropertyreno@gmail.com
**Properties:** 6-unit residential portfolio, Wilson NC

---

## What Was Built (Session Summary)

This is a fully custom property management web app built from scratch in a single session. It replaces the existing Google Sheets rent tracker with a live, two-sided web application.

### What exists in this codebase right now

**Tenant Portal (`/tenant`)**
- Login with email + password
- Balance card showing current month's rent, due date, and paid/unpaid status
- Pay Now button → Stripe Checkout (redirects to Stripe's hosted payment page)
- Payment history table (all months, all years)
- Document downloads (lease PDFs stored in Supabase Storage)

**Owner Dashboard (`/owner`)**
- Spreadsheet-style rent grid: one row per tenant, one column per month
- Cell colors: green = paid with date, yellow = due this month (click to mark paid manually), red = late, dash = future
- Year selector to view historical records
- Summary stats: total properties, paid this month, amount collected, monthly rent roll
- CSV export — downloads the same layout as the original Google Sheet

**Login Page (`/login`)**
- Shared login for both owner and tenants
- Auto-routes to `/owner` or `/tenant` based on the user's role in Supabase

**API Routes**
- `POST /api/stripe/checkout` — creates a Stripe Checkout session, returns redirect URL
- `POST /api/webhooks/stripe` — receives Stripe payment confirmation, writes `paid` record to database
- `GET /api/export?year=YYYY` — returns CSV of the full year's rent sheet
- `GET /api/documents/[id]` — generates a signed Supabase Storage URL and redirects to download

**Database Schema (`supabase/schema.sql`)**
- `properties` table — 6 addresses
- `tenants` table — linked to Supabase auth users, stores rent amount, due day, lease dates
- `payments` table — one record per tenant per month/year, with paid date and Stripe payment intent ID
- `documents` table — lease PDFs with storage path
- Row Level Security (RLS) — tenants can only see their own data; owner sees everything

---

## Design System

Styled to match the DAC Internal Tools visual language, with Blackburn Realty branding.

**Fonts (Google Fonts)**
| Role | Font |
|---|---|
| Body / UI | DM Sans (400, 500, 600) |
| Headers / Stat numbers | Cormorant Garamond (400, 600) — elegant serif |
| Labels / Metadata / Mono | DM Mono (400, 500) — uppercase tracked |

**Colors**
| Token | Hex | Use |
|---|---|---|
| `--green-800` | `#2d4a38` | Primary accent — Blackburn Realty logo green |
| `--green-700` | `#3a5a46` | Hover states |
| `--green-100` | `#eef4f0` | Paid badge background |
| `--bg` | `#f8f6f2` | Page background (warm beige) |
| `--surface` | `#ffffff` | Cards, tables |
| `--border` | `#e4e0d8` | All borders (tan) |
| `--text-primary` | `#1a1a18` | Main text |
| `--text-secondary` | `#4a4a45` | Subtext |
| `--text-muted` | `#a8a49c` | Labels, metadata |
| `--paid-bg/text` | `#eef4f0` / `#1e4d30` | Paid status badges |
| `--late-bg/text` | `#fdf0ef` / `#c0392b` | Late status badges |
| `--due-bg/text` | `#fef9e6` / `#8a7a1a` | Due this month badges |

**Principles**
- Warm neutral palette, not cold gray — matches DAC tools aesthetic
- DM Mono used for all labels, metadata, amounts, dates — gives a clean data-dashboard feel
- Cormorant Garamond on all large numbers and titles — refined, property-brand feel
- 10–14px border radius throughout — soft, not boxy

---

## Tech Stack

| Layer | Tool | Notes |
|---|---|---|
| Framework | Next.js 16 (App Router) | TypeScript, Tailwind CSS |
| Database | Supabase (Postgres) | Free tier covers 6 units easily |
| Auth | Supabase Auth | Email/password, role stored in user metadata |
| File Storage | Supabase Storage | Lease PDFs in `documents` bucket |
| Payments | Stripe Checkout | Hosted payment page — no PCI burden |
| Hosting | Vercel (recommended) | Free tier, auto-deploys from GitHub |

---

## Setup — Step by Step

### 1. Supabase

1. Create a free project at supabase.com
2. Open the **SQL Editor** and run the full contents of `supabase/schema.sql`
   - Update the 6 property addresses at the bottom of the file before running
3. Go to **Project Settings → API**, copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY`
4. Go to **Storage**, create a bucket named `documents`, set it to **private**

### 2. Create Your Owner Account

In Supabase → **Authentication → Users**, add a user with your email. Then run this SQL to give it owner access:

```sql
update auth.users
set raw_user_meta_data = jsonb_set(coalesce(raw_user_meta_data, '{}'), '{role}', '"owner"')
where email = 'blackburnpropertyreno@gmail.com';
```

### 3. Add Tenants

For each tenant, either invite them through Supabase Auth or create the user manually, then run:

```sql
-- First get property IDs
select id, address from properties;

-- Then insert each tenant
insert into tenants (user_id, property_id, name, email, phone, rent_amount, due_day)
values (
  'auth-user-uuid-here',
  'property-uuid-here',
  'Tenant Full Name',
  'tenant@email.com',
  '252-555-5555',
  800.00,   -- monthly rent amount
  1         -- day of month rent is due (e.g. 1 = 1st of month)
);
```

### 4. Stripe

1. Create account at stripe.com
2. Go to **Developers → API Keys**, copy:
   - Publishable key → `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - Secret key → `STRIPE_SECRET_KEY`
3. To enable ACH bank transfers: **Settings → Payment methods → ACH Direct Debit → Enable**
4. For webhooks (needed for payments to auto-mark paid):
   - **Developers → Webhooks → Add endpoint**
   - URL: `https://your-domain.com/api/webhooks/stripe`
   - Event: `checkout.session.completed`
   - Copy the Signing secret → `STRIPE_WEBHOOK_SECRET`

> **Note:** While developing locally, use [Stripe CLI](https://stripe.com/docs/stripe-cli) to forward webhooks: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`

### 5. Fill in .env.local

Open `.env.local` in this folder and replace all placeholder values:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_APP_URL=https://your-vercel-domain.vercel.app
```

### 6. Run Locally

```bash
cd rental-portal
npm install
npm run dev
```

Open http://localhost:3000 — redirects to `/login`.

### 7. Deploy to Vercel

Option A — CLI:
```bash
npx vercel
```

Option B — GitHub:
1. Push this folder to a GitHub repo
2. Import it at vercel.com
3. Add all `.env.local` variables under **Settings → Environment Variables**
4. Update `NEXT_PUBLIC_APP_URL` to your live Vercel domain
5. Update the Stripe webhook URL to your live domain

---

## File Structure

```
rental-portal/
├── .env.local                         ← Fill this in with your keys
├── supabase/
│   └── schema.sql                     ← Run this first in Supabase SQL editor
├── src/
│   ├── app/
│   │   ├── globals.css                ← Design tokens, Google Fonts import
│   │   ├── layout.tsx                 ← Root layout, metadata
│   │   ├── page.tsx                   ← Root redirect (owner/tenant)
│   │   ├── login/
│   │   │   └── page.tsx               ← Shared login page
│   │   ├── owner/
│   │   │   └── page.tsx               ← Owner dashboard (server component)
│   │   ├── tenant/
│   │   │   └── page.tsx               ← Tenant portal (server component)
│   │   └── api/
│   │       ├── stripe/checkout/       ← Creates Stripe Checkout session
│   │       ├── webhooks/stripe/       ← Stripe webhook → marks payment paid
│   │       ├── export/                ← CSV export of rent sheet
│   │       └── documents/[id]/        ← Signed document download URL
│   ├── components/
│   │   ├── OwnerDashboard.tsx         ← Spreadsheet-style rent grid
│   │   └── TenantPortal.tsx           ← Tenant pay/history/docs view
│   └── lib/
│       ├── supabase/
│       │   ├── client.ts              ← Browser Supabase client
│       │   └── server.ts              ← Server Supabase client (cookie-based)
│       └── stripe.ts                  ← Stripe SDK instance
```

---

## Payment Flow (How It Works End-to-End)

```
Tenant clicks "Pay Now"
    ↓
POST /api/stripe/checkout  (creates Stripe session, returns URL)
    ↓
Tenant redirected to Stripe hosted checkout page
(card, ACH, Apple Pay, Google Pay)
    ↓
Payment completes on Stripe
    ↓
Stripe sends webhook to POST /api/webhooks/stripe
    ↓
Webhook writes { status: "paid", paid_date: today } to Supabase payments table
    ↓
Owner dashboard auto-shows green cell on next load
```

If a tenant pays but the webhook fails (rare), the owner can manually click "DUE" on the dashboard to mark it paid.

---

## Stripe Fee Reference

| Payment Method | Fee | Who Pays |
|---|---|---|
| ACH bank transfer | 0.8%, max $5 | Configurable — pass to tenant or absorb |
| Debit card | 2.9% + 30¢ | Configurable |
| Credit card | 2.9% + 30¢ | Configurable |
| Apple Pay / Google Pay | Same as card | Configurable |

To pass fees to the tenant, adjust the `unit_amount` in `src/app/api/stripe/checkout/route.ts`.

---

## Planned Future Features

These were discussed but not yet built. Listed in order of priority.

### High Priority

**1. Owner document upload UI**
Currently, lease PDFs are uploaded manually via the Supabase Storage dashboard + SQL insert.
- Add a file upload button in the owner dashboard, per tenant row
- Drag-and-drop PDF → uploads to Supabase Storage → inserts `documents` record automatically
- Files: `src/app/owner/page.tsx`, `src/components/OwnerDashboard.tsx`, new API route `POST /api/documents`

**2. Tenant self-service password reset / invite flow**
Currently, tenant accounts are created manually in Supabase.
- Add an "Invite Tenant" button in owner dashboard → sends Supabase magic link email
- Tenant sets their own password on first login
- Files: new API route `POST /api/tenants/invite`

**3. Autopay / recurring payments**
Currently, tenant must manually click "Pay Now" each month.
- Use Stripe Billing with a subscription or saved payment method
- Tenant authorizes autopay once; Stripe charges automatically on due date
- Requires Stripe Customer + Payment Method setup

### Medium Priority

**4. Google Sheet sync**
The existing Google Sheet rent tracker should stay in sync as a backup.
- On each successful Stripe webhook, also write to the Google Sheet via Google Sheets API
- Or: add a "Sync to Sheet" button on the owner dashboard
- Requires Google service account credentials

**5. Tenant management panel (owner)**
Currently tenants are added via raw SQL.
- Add/edit/deactivate tenants from the owner dashboard UI
- Set rent amount, due date, property assignment, lease dates
- Files: new page `src/app/owner/tenants/page.tsx`

**6. Late fee tracking**
- Mark a payment as "late fee assessed" with a dollar amount
- Show late fees as separate line items in tenant payment history
- Modify `payments` table to support fee_amount field

**7. Maintenance request log** *(optional — owner said tenants text directly now)*
- Simple form for tenants to submit a maintenance note
- Owner sees a log in the dashboard
- Not urgent since the current text-based workflow is fine

### Lower Priority

**8. Mobile-optimized owner dashboard**
The rent grid is wide by design (12 months). On mobile, this requires horizontal scroll.
- Add a mobile "card view" that shows current month status per tenant instead of the full grid
- Auto-switch based on screen width

**9. Email/SMS reminders**
- 3-day and 1-day before-due reminders to tenants
- Via Resend (email) or Twilio (SMS)
- Triggered by a scheduled job (Vercel Cron or Supabase Edge Functions)

**10. Annual summary / tax export**
- Owner can export a full year's income per property (for Schedule E)
- Includes rent collected, late fees, and notes
- CSV or PDF format

---

## Known Limitations / Notes

- **No dark mode** — intentional. The warm beige palette is fixed. Dark mode can be added later if needed.
- **No multi-owner support** — the app assumes one owner. Role check is `user_metadata.role === "owner"`. Adding a second owner means manually adding the role to their Supabase user.
- **Webhook required for auto-paid** — if Stripe webhooks aren't configured, payments will process on Stripe but the dashboard won't update automatically. The owner can manually mark paid by clicking "DUE".
- **Document upload is manual** — must use Supabase dashboard + SQL for now. See Future Features #1.
- **Stripe test mode** — the `.env.local` template uses `pk_test_` / `sk_test_` keys. Switch to live keys before going live with real tenants.

---

## Handoff Checklist

- [ ] Run `supabase/schema.sql` in Supabase SQL editor (update addresses first)
- [ ] Create owner account in Supabase Auth, run the SQL to set role = "owner"
- [ ] Add tenants via SQL (get property UUIDs first)
- [ ] Fill in all 7 values in `.env.local`
- [ ] Enable ACH in Stripe payment settings
- [ ] Set up Stripe webhook pointing to live domain
- [ ] Deploy to Vercel, add env vars, update `NEXT_PUBLIC_APP_URL`
- [ ] Test: log in as owner, log in as tenant, run a test payment in Stripe test mode
- [ ] Switch Stripe to live mode, update keys in Vercel env vars
