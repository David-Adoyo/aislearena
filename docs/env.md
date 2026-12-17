# Environment variables

Copy these into Vercel (Project → Settings → Environment Variables) or `.env.local`. Never commit real values.

## Platform (database, auth, payments)

Without `DATABASE_URL` the site runs as the public catalogue only: every signed-in area shows "This part of the platform isn't switched on yet".

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes, for the platform | Postgres connection string (Supabase "Session pooler" URL works) |
| `DATABASE_SSL` | no | `off` to disable TLS (local only). TLS is automatic for non-local hosts |
| `DATABASE_POOL_MAX` | no | Pool size per server instance (default 10; keep low on serverless) |
| `APP_ENVIRONMENT` | yes | `development`, `preview` or `production`. Production disables the sandbox payment provider, on-screen sign-in codes and demo data (the database also rejects `is_demo` rows) |
| `APP_URL` | yes | Public origin used for payment callbacks and links in emails |
| `SESSION_SECRET` | yes in production | 32+ random characters; signs session cookies |
| `TICKET_SIGNING_PRIVATE_KEY` | yes in production | Ed25519 private key (PKCS#8 PEM, `\n` escapes allowed) that signs ticket QR codes. Outside production a key is generated per process |
| `TICKET_SIGNING_KEY_ID` | no | Key id embedded in QR codes (default `k1`) |
| `TICKET_SIGNING_PREVIOUS_PUBLIC_KEYS` | no | Retired public keys as JSON `{"kid": "PEM"}`, still accepted at the gate during rotation |
| `CRON_SECRET` | yes | Bearer token for `/api/cron/sweep` |
| `SANDBOX_WEBHOOK_SECRET` | no | Signs sandbox payment callbacks (non-production only) |

Generate a ticket signing key:

```bash
openssl genpkey -algorithm ed25519 | awk '{printf "%s\\n", $0}'
```

## M-Pesa (Daraja STK Push) — implemented, untested against Safaricom

All five must be set, otherwise M-Pesa falls back to the sandbox outside production and is unavailable in production.

| Variable | Purpose |
|---|---|
| `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET` | Daraja app credentials |
| `MPESA_SHORTCODE`, `MPESA_PASSKEY` | Paybill/till and Lipa Na M-Pesa passkey |
| `MPESA_CALLBACK_SECRET` | Random path segment in the callback URL `/api/payments/webhook/mpesa/<secret>` |
| `MPESA_BASE_URL` | `https://sandbox.safaricom.co.ke` (default) or `https://api.safaricom.co.ke` |

Card payments have no provider yet ({{CARD_PSP}}); they run only through the sandbox outside production.

## Email

| Variable | Purpose |
|---|---|
| `RESEND_API_KEY` | Sends sign-in codes, notifications and public form leads. Without it, codes are shown on screen (non-production) and messages are logged |
| `EMAIL_FROM` | Sender for platform email |
| `LEADS_INBOX`, `LEADS_FROM` | Recipient and sender for public form submissions |

## Public site

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical origin (default `https://aisleandarena.com`) |
| `NEXT_PUBLIC_DEMO_CONTENT` | `on` / `off` override for sample catalogue content (default: on except Vercel production) |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | Search console verification |

## Scheduled sweep

`/api/cron/sweep` releases expired ticket holds, re-queries stuck payments, times out abandoned payment intents and auto-completes delivered bookings. Call it every 5 minutes with `Authorization: Bearer $CRON_SECRET`. Vercel Hobby crons run at most daily, so use one of:

- Supabase `pg_cron` + `pg_net` calling the URL, or
- an external scheduler (GitHub Actions schedule, cron-job.org), or
- a Vercel Pro cron in `vercel.json`.

Nothing breaks without it: expired holds are also released when the next buyer starts checkout, but stuck payments wait for the provider callback and delivered bookings are not auto-completed.
