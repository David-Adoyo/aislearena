# Supabase

The platform database runs on Supabase project **aislearenaevents** (`ihvexkvanmgfiwbwfxtt`,
region eu-west-3, organisation "aislearena", free plan).

## What is loaded

- All migrations in `supabase/migrations` (0001–0017): 93 tables, every one with row-level security.
- Sample data from `scripts/seed.ts` (all `is_demo`, labelled "Sample"): 20 organisations, 16 listings,
  13 events, 26 ticket types, 31 packages, 7 sample accounts, 1 enquiry.
- `platform_settings.environment` = `preview`. Set it to `production` only after deleting sample
  rows: production rejects demo rows.

## Security notes

- Supabase exposes the `public` schema through its REST API with the anon key. Migration 0016 removes
  EXECUTE from anon/authenticated on every function, then grants back only read-only RLS helpers and
  actions that check the caller. Order creation, fulfilment, holds and audit writes are server-only.
  Verified against the live REST API (permission denied) and covered by an integration test.
- The security advisor's remaining warnings are those intended grants, plus extensions in `public`.

## Live deployment

- Vercel team "aislearena", project `aislearena`, linked to this GitHub repository; every push to
  `claude/lucid-hamilton-8tsu08` deploys to https://aislearena.co.ke (region cdg1, Paris); aislearena.vercel.app forwards there.
- `DATABASE_URL` uses the transaction pooler (port 6543). The database password was reset through the
  Management API and written straight into Vercel; it is not stored anywhere else. To rotate it, reset it
  again in Supabase (Project Settings → Database) and update `DATABASE_URL` in Vercel.
- `APP_ENVIRONMENT=preview`: sample content on, sandbox payments only, sign-in codes shown on screen
  (no `RESEND_API_KEY` yet). Health check: `/api/health`.
- Verified live: ticket purchase (sandbox M-Pesa) → QR codes → scan → attendance; enquiry → quotation →
  booking → deposit → completion → payout request.

## Connecting the app

The app talks to Postgres directly (`pg`), as the database owner for server work and as
`authenticated` (with the user id in `request.jwt.claims`) for row-level security.

1. Dashboard → Project Settings → Database → Connection string → **Transaction pooler**
   (port 6543). Copy it with the database password.
2. Set in Vercel (or `.env.local`): `DATABASE_URL`, `SESSION_SECRET` (32+ random characters),
   `APP_URL`, `APP_ENVIRONMENT=preview`, `CRON_SECRET`. Optional: `SUPABASE_URL` and
   `SUPABASE_SERVICE_ROLE_KEY` to store photos in Supabase Storage. See `docs/env.md`.

## Applying a new migration

Through the Management API (no direct database connection needed):

```bash
python3 -c "import json;print(json.dumps({'query':open('supabase/migrations/0018_x.sql').read()}))" \
  | curl -s -X POST https://api.supabase.com/v1/projects/ihvexkvanmgfiwbwfxtt/database/query \
      -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" -H 'Content-Type: application/json' --data-binary @-
```

## Email templates

Branded Supabase Auth templates are in `supabase/templates/` (rebuild with
`npx tsx scripts/build-email-templates.ts`). Supabase refuses custom auth templates on the free plan
unless custom SMTP is configured (Authentication → Emails → SMTP). The app's own emails (sign-in codes,
confirmations, bookings, tickets) are sent through Resend with the same design and don't depend on this.
