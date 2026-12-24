# Aisle & Arena — System architecture

## Overview
```
Browser (Next.js pages, React server components, small client islands)
   │  server actions / route handlers
   ▼
Next.js 16 on Vercel (region cdg1, Paris)
   ├── lib/server/*      domain services (auth, bookings, ticketing, payments, ledger, admin)
   ├── modules/*         pure domain logic (fees, ledger postings, payment providers, email layout)
   ├── app/api/*         webhooks, scanning, OAuth, cron, health, media
   │
   ├──► Supabase Postgres (Paris)   RLS on every table; security-definer functions for money and tickets
   ├──► Resend                      transactional email from hello@aislearena.co.ke
   ├──► Paystack / M-Pesa Daraja    behind the payment provider interface
   └──► Africa's Talking (planned)  SMS
```

## Key decisions
| Decision | Where |
|---|---|
| Global-ready markets, Kenya-only launch | `docs/adr/0001`, `docs/adr/0004` |
| English and Kiswahili only | `docs/adr/0005` |
| Passwordless sign-in with server sessions; staff need TOTP two-step | `lib/server/auth.ts`, migration 0013 |
| Double-entry ledger for all money; journals immutable | migration 0006, `modules/ledger` |
| Payment provider abstraction (`createCharge`, `queryStatus`, `parseWebhook`, `refund`) | `modules/payments/types.ts` |
| Payment success only from server-side status query | `lib/server/payments.ts` `confirmIntent` |
| Sample content isolated behind `NEXT_PUBLIC_DEMO_CONTENT` and the `/demo` section | `lib/demo.ts`, `lib/data.ts` |
| Read catalogue merges database listings with samples; memoised 30 s; pages revalidate every 5 min | `lib/data.ts` |

## Request flows
- **Ticket purchase:** checkout → `create_ticket_order` (holds inventory, computes fees server-side) → payment intent → provider → webhook or return → `confirmIntent` re-queries provider → fulfilment issues signed QR tickets → ledger journal.
- **Booking:** enquiry → quotation versions → accept → payment schedule → deposit intent → confirmation → completion → payout eligibility.
- **Scanning:** scanner device signs in as gate staff → online `/api/scan` or offline pack with later `/api/scan/sync`; each ticket admits once per credential version.

## Environments
- **Production:** Vercel project `aislearena` (team aislearena), branch `claude/lucid-hamilton-8tsu08` auto-deploys; currently in preview mode (samples on, test payments).
- **Local:** Next.js plus local Postgres on port 54322 with the same migrations.
