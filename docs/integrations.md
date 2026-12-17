# Integrations

| Integration | Status | Where |
|---|---|---|
| Postgres (Supabase-compatible) | Operational locally; no hosted database yet | `lib/server/db.ts`, `supabase/migrations` |
| Sandbox payments (M-Pesa and card flows) | Working, non-production only | `modules/payments/providers/sandbox.ts` |
| M-Pesa Daraja STK Push + status query | Implemented, **untested against Safaricom** | `modules/payments/providers/mpesa.ts` |
| M-Pesa reversals / B2C payouts | Not built (needs initiator credentials and approval) | — |
| Card PSP | Not chosen ({{CARD_PSP}}); sandbox only | — |
| Email (Resend) — sign-in codes, notifications, leads | Implemented, untested with a live key | `lib/server/notify.ts`, `lib/leads.ts` |
| SMS | Not integrated ({{SMS_PROVIDER}}); SMS templates are recorded only | `lib/server/notify.ts` |
| KRA eTIMS | Reference number capture only | booking page |
| Scheduler for `/api/cron/sweep` | Not configured (see `docs/env.md`) | `app/api/cron/sweep/route.ts` |
| Geolocation | Working: `x-vercel-ip-country` / `cf-ipcountry` → `aa_country` cookie | `proxy.ts` |

Payment callbacks go to `/api/payments/webhook/<provider>/<secret>`. Every callback is stored before processing, signatures are checked, and processing is idempotent (duplicates produce one payment and one journal). Confirmation always re-queries the provider; the callback alone never marks a payment as paid.
