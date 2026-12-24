# Aisle & Arena — Deployment guide

## Where things run
| Piece | Service | Notes |
|---|---|---|
| Web app | Vercel project `aislearena` | Pushes to `claude/lucid-hamilton-8tsu08` deploy automatically to https://aislearena.co.ke (www.aislearena.co.ke and aislearena.vercel.app forward there with a 308) |
| Database | Supabase project `aislearenaevents` (`ihvexkvanmgfiwbwfxtt`, Paris) | Migrations in `supabase/migrations/` |
| Email | Resend, domain aislearena.co.ke (verified) | Sender hello@aislearena.co.ke; DNS at HostPinnacle |
| Domain | aislearena.co.ke | Not yet pointed at Vercel |

## Environment variables
Full list with meanings in `docs/env.md`. Set in Vercel today: `DATABASE_URL`, `DATABASE_POOL_MAX`, `SESSION_SECRET`, `CRON_SECRET`, `TICKET_SIGNING_PRIVATE_KEY`, `TICKET_SIGNING_KEY_ID`, `SANDBOX_WEBHOOK_SECRET`, `APP_ENVIRONMENT`, `APP_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_DEMO_CONTENT`, `RESEND_API_KEY`, `EMAIL_FROM`, `LEADS_INBOX`. Missing for go-live: `PAYSTACK_SECRET_KEY`, `MPESA_*`, `AFRICASTALKING_*`, `GOOGLE_CLIENT_ID`/`SECRET`.

## Applying a database migration
1. Add `supabase/migrations/00NN_name.sql`.
2. Run it locally against Postgres on port 54322 and run `TEST_DATABASE=1 npx vitest run tests/integration`.
3. Apply to Supabase through the dashboard SQL editor or the Management API (`POST /v1/projects/{ref}/database/query`).
4. Re-run Supabase's security advisor.

## Pointing aislearena.co.ke at Vercel
1. Vercel → project → Settings → Domains → add `aislearena.co.ke` and `www.aislearena.co.ke`.
2. At HostPinnacle add the records Vercel shows (an A record for the apex, a CNAME for `www`). Keep the Resend records (`resend._domainkey`, `send`, `rsend`) and the MX record untouched.
3. Set `NEXT_PUBLIC_SITE_URL` and `APP_URL` to `https://aislearena.co.ke` and redeploy.

## Go-live switch
Follow `docs/launch-checklist.md`: Vercel Pro and Supabase Pro, live payment keys, `NEXT_PUBLIC_DEMO_CONTENT=off`, `APP_ENVIRONMENT=production`, rotate secrets, real KSh 10 purchase and refund.
