# Stage report — Stages 2 to 12 (built consecutively, one review pause)

The owner asked for every remaining stage to be built without a Preview Pause, so this single report covers Stages 2–12 in the masterplan's A6 format.

Preview URL: none yet. Vercel deploys are blocked (team over fair-use limits). Run locally with the steps in the README.

## Built (user-visible)

- **Identity & organisations (2):** email one-time-code sign-in, profiles, organisations with vendor/organiser capabilities, memberships and roles, verification submissions and admin review queue, platform staff roles (finance, operations, trust & safety, support, content, super admin).
- **Marketplace (3):** vendor portal with listings (packages, prices in minor units), storefront "Request a quote" when the platform is on, reviews with vendor replies.
- **Enquiries, quotations, bookings (4):** enquiry → versioned quotation (immutable once sent) → acceptance → booking with deposit/balance schedule, messaging with contact-detail detection, cancellation with refund preview, disputes, eTIMS reference capture.
- **Event workspace (5):** projects with checklist, budget (estimate/committed/paid), vendors, payments, schedule, guests with RSVP, documents, inspiration, collaborators by invite.
- **Payments & ledger (6):** provider abstraction, sandbox provider (M-Pesa and card flows), Daraja STK Push provider, webhook store with signature checks and idempotency, double-entry ledger, fee engine (promotion → organisation → category → global, founding 8%), receipts on the pay page.
- **Ticketing (7):** organiser portal, event builder (ticket types, gates, promo codes, staff, devices), review before sale, holds with sweeper, paid and free checkout, Ed25519-signed QR credentials, My Tickets, transfers, announcements, pause/postpone/cancel.
- **Gate (8a/8b):** scanner PWA with camera scanning, manual code and name lookup, atomic check-in, live attendance. Offline pack download and the conflict resolver exist on the server; the scanner does not yet work offline (8b not claimed). Seating (8c) not built.
- **Refunds, payouts, reconciliation, tax (9):** refund calculator and queue with dual approval above threshold, payout engine with cool-off and maker-checker, statement import and exception matching, tax rules (inactive until confirmed), ledger and trial balance views.
- **Admin, trust & monetisation (10):** admin queues for verification, events, disputes, reports, payouts, refunds, reconciliation, ledger, fee rules (proposal + approval), notification templates, audit log. Disputes freeze payouts.
- **AI (11):** grounded planning assistant at `/plan/assistant` — parses a one-sentence brief, gives an indicative budget split and suggests only listed professionals who serve the named city. Deterministic rules, no LLM ({{AI_PROVIDER}} open).
- **Hardening (12):** private pages are noindex, no-store and excluded in robots.txt; camera permission only on `/scan`; open-redirect protection on return URLs; RLS on every table.

## Tested

- Unit (Vitest): 53 passed — money, fees, tax, state machines, refunds, credentials, ledger, payouts, reconciliation, offline conflicts, notifications, planner, SEO, i18n.
- Database integration (`npm run test:db`, real Postgres 16): 18/18 passed, including the masterplan must-pass cases: 500 concurrent buyers for 50 tickets → exactly 50; duplicate callbacks ×3 → one payment, one journal; two gates scanning one ticket → one accepted; transferred ticket's old QR rejected; late payment after hold expiry → automatic refund; quotation accepted twice → one booking; payout cool-off; demo insert in production rejected; RLS isolation.
- End-to-end (Playwright, `tests/e2e`): two journeys covering sign-in, ticket checkout via sandbox M-Pesa and card, free tickets, enquiry → quote → deposit → delivery → payout, organiser event creation → ops approval → public page, gate scan and attendance, ticket transfer, finance payout approval, all admin pages. Zero browser errors.
- `next build`: passes with and without a database configured.

## Not done / deferred

- Phone OTP and Google sign-in; staff MFA.
- Offline scanning in the scanner UI (8b) and reserved seating (8c).
- Free/Pro plans, billing and sponsored placements (schema only).
- Media upload pipeline (listings use the existing artwork), map view.
- pgTAP suite (covered instead by the Vitest integration tests against real Postgres); k6 load tests; axe accessibility checks.
- Translation of portal screens (English only); public pages are in English and Kiswahili (ADR 0005).
- Public catalogue pages still read the sample content files; events created in the organiser portal get their own database-backed pages.

## Placeholders still open

See `docs/placeholders.md`.

## Integrations

- Database: operational locally; no hosted database provisioned.
- M-Pesa Daraja: implemented, **untested against Safaricom** (needs credentials and go-live).
- Card payments: sandbox only — no PSP chosen ({{CARD_PSP}}).
- Email (Resend): implemented, untested with a live key. SMS: not integrated ({{SMS_PROVIDER}}).
- eTIMS: reference capture only; no KRA integration.

## Decisions needed

1. **Hosting for the database** — recommend Supabase (Postgres 15+, migrations run as-is, `pg_cron` for the sweep).
2. **Card PSP** — recommend one that supports KES settlement and M-Pesa reconciliation (e.g. Paystack or Pesapal).
3. **Vercel** — unblock the team or use another team, then deploy a Preview with `APP_ENVIRONMENT=preview`.
4. **Commercial numbers** — confirm 12% commission, 6% ticket fee, founding 8% for 6 months.

## Risks and known issues

- Sample event pages show illustrative "sold" counts that differ from database inventory.
- Without a scheduler calling `/api/cron/sweep`, expired holds are released only when the next buyer starts checkout, and stuck payments wait for the provider callback.
- Legal pages are plain-language commitments, not lawyer-reviewed terms.

## Proposed next stage

Provision Supabase and a Vercel Preview, connect Daraja sandbox credentials and Resend, then run the E2E suite against the preview.
