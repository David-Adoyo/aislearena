# Aisle & Arena — Technical audit

*Audit date: 24 December 2026. Codebase: branch `claude/lucid-hamilton-8tsu08`. Live: https://aislearena.vercel.app (Vercel, preview mode) with Supabase project `aislearenaevents`.*

This audit follows section 3 of the masterplan prompt. Every status below was checked against the source code, the database migrations and, where possible, the live site. Nothing was marked "working" on the strength of code alone: where a feature was only exercised in tests or a simulated provider, the status says so.

## How the audit was done

- **Source:** 83 pages, 9 API routes, 19 database migrations (about 95 tables across the public, private and auth schemas) and the server modules in `lib/server/` were read.
- **Database:** schema, row-level security (RLS) and function privileges were inspected; Supabase's own security advisor was run earlier (results in `AISLE_ARENA_SECURITY_REVIEW.md`).
- **Tests run today:** 74 unit tests and 29 database integration tests pass; automated accessibility checks (axe, WCAG 2.1 AA) pass on 21 public pages; phone-width overflow checks pass.
- **Live journeys run on the production deployment:** sign-up, email sign-in code (delivered through Resend from hello@aislearena.co.ke), test ticket purchase and scan, enquiry → quote → booking → deposit → payout request, vendor ticket sales with commission reporting.

## Status key

| Status | Meaning |
|---|---|
| ✅ Working | Implemented and verified end to end |
| 🟡 Incomplete | Implemented, but parts of the specification are missing |
| 🎨 Visual only | Shown in the interface but does nothing real yet |
| ❌ Missing | Not built |
| 🔴 Broken / insecure | Defect or security problem found |
| 🏗 Needs architecture | Works, but the structure will not carry the next stage |

## Summary table (masterplan format)

| Area | Current status | Identified gap | Priority | Recommended action |
|---|---|---|---|---|
| Authentication | ✅ Working | Email codes, phone codes, Google sign-in, staff two-step verification all built. Email verified live. SMS (Africa's Talking) and Google keys not connected, so those two methods are untested. | High | Connect Africa's Talking and Google keys; keep email as the default. |
| Service marketplace | 🟡 Incomplete | Listings, profiles, packages, enquiries and quotes work. Missing: budget, rating, verification and availability filters; sorting; search suggestions; saved favourites; recently viewed; public reviews on profiles; (SEO URL pattern `/providers/{category}/{name}` done 24 Dec 2026.) | High | Phase 3 below. |
| Venue booking | 🟡 Incomplete | Venues are listings with capacity. Database has `resources` and `resource_blocks` with a no-overlap constraint, but owners have no availability calendar, amenities editor or directions; no venue-specific commission. | High | Venue profile fields + availability calendar (Phase 3). |
| Ticketing | 🟡 Incomplete | Strong core: inventory holds, no overselling, signed QR codes, single-use scans, offline scanning, reserved seating, transfers, refunds, promo codes, hidden tiers. Missing in the organiser UI: sales opening/closing dates (the database supports them), complimentary tickets, group tickets, per-attendee names at checkout, event-level terms. | High | Phase 5 items. |
| Payments | 🟡 Incomplete | Provider abstraction, server-side verification before marking paid, double-entry ledger, reconciliation, refunds. M-Pesa Daraja code written but never run against Safaricom; Paystack built and tested only against a simulated Paystack; no live key in Vercel. Card and M-Pesa run in test mode only. | Critical | Add Paystack test key; Daraja sandbox run; then live keys and one real KSh 10 purchase and refund. |
| Admin dashboard | 🟡 Incomplete | Operations overview, verification, disputes, refunds, payouts, ledger, reconciliation, fees, promotions, audit log, and the new account/organisation/booking/order directory. Missing: analytics dashboards (marketplace, financial, growth), category management, review moderation queue, campaign management. | High | Analytics dashboard (Phase 7). |
| Security | ✅ Working, with follow-ups | RLS on every table; payment and ticket functions restricted to the server; staff two-step verification; staff codes never shown on screen; webhook signatures checked. Follow-ups: secrets rotation before launch, a Default environment variable holds a Supabase password in plain text. | Critical | See security review. |
| SEO | ✅ Working | Canonicals, hreflang (en/sw), sitemap, structured data, noindex for samples and thin pages, share images. Masterplan URL patterns in place since 24 Dec 2026, old addresses redirect permanently. Gap: English-only guides, help and legal. | Medium | Translate guides, help and legal. |

## Detailed findings by area

### 1. Homepage and navigation — ✅ Working
- Video hero (six real clips, reduced-motion fallback), poster-style sections, demo teaser, countdowns on events, dark occasions band.
- Navigation: Plan, Services, Venues, Events, Demo; mobile menu; language switch (English/Kiswahili).
- Gap: the "Plan" and "Venues" homepage cards and town/guide pages still show plain panels where photos are planned.

### 2. Authentication and account creation — ✅ Working
- Passwordless email codes (live, delivered), phone codes (needs SMS provider), Google (needs keys), authenticator-app two-step for staff with recovery codes.
- Fixed this month: new accounts could not be created on Supabase (missing id default). Verified live.
- Gap: no email change flow in the account screen; account deletion is a request, not self-service.

### 3. Customer dashboard — 🟡 Incomplete
- Working: bookings, enquiries, quotes, payments, tickets (with QR), ticket transfer, event workspace (guests, budget, tasks, collaborators), security settings.
- Missing: saved favourites, recently viewed, notification preferences screen, review history.

### 4. Service-provider portal — 🟡 Incomplete
- Working: onboarding wizard, listings and packages, photos, enquiries, quotes, bookings, earnings and payouts, plans, promotion, reviews and replies, ticket sales with costing.
- Missing: availability calendar, business analytics beyond earnings, document upload for verification from the portal (admin side exists).

### 5. Venue-owner functionality — 🟡 Incomplete
- Venues share the provider portal. Capacity is stored; amenities, facilities, directions and availability are not editable.
- The database's no-double-booking constraint on resources is not yet used by a venue calendar.

### 6. Event-organiser functionality — 🟡 Incomplete
- Working: event creation, ticket tiers, promo codes, seating plans, orders, attendees, gate staff and scanners, announcements, refunds, recap photos, earnings.
- Missing in the interface: sales windows per tier, complimentary tickets, group tiers, event terms, per-event analytics (sell-through over time, sources).

### 7. Search and filtering — 🟡 Incomplete
- Working: category, town, event type, free text; sponsored placements; thin-page protection.
- Missing: budget, rating, verified-only, availability by date, sorting, suggestions, related services, featured/recommended logic beyond sponsorship.

### 8. Booking workflows — ✅ Working (core) / 🟡 incomplete (extras)
- Working: enquiry → quote versions → acceptance → deposit and balance schedule → confirmation → completion → review; cancellation by policy; disputes; status history; idempotent creation.
- Missing: instant booking, rescheduling request flow, clarification requests as a distinct step (messages exist).

### 9. Ticketing — 🟡 Incomplete (see summary)

### 10. Payment integrations — 🟡 Incomplete (see summary)
- Server-side confirmation is enforced: `confirmIntent` always re-queries the provider before marking anything paid; webhooks are signature-checked and idempotent.

### 11. Notifications — 🟡 Incomplete
- Working: in-app notifications, templates table, delivery through Resend email (live).
- Missing: SMS delivery (provider not connected), WhatsApp (channel exists in the schema, no integration), event reminders scheduler (the daily cron could carry it), notification preferences screen.

### 12. Admin dashboard — 🟡 Incomplete (see summary)

### 13. Database structure — ✅ Working / 🏗 one item
- About 95 tables, constraints, triggers, RLS; double-entry ledger with balanced journals; audit logs.
- 🏗 `fee_rules.kind` only knows `service_commission` and `ticket_fee`; venue bookings need their own transaction type so venue commission can differ (masterplan: 8–10%).

### 14. API endpoints — ✅ Working
- Server actions for all writes; routes for payment webhooks, scanning (online, offline pack, sync), Google OAuth, cron sweep, health, media.

### 15. Security and access control — ✅ Working (see security review)

### 16. Mobile responsiveness — ✅ Working
- No horizontal overflow on phone widths across checked pages; sticky actions on key pages.

### 17. SEO and discoverability — ✅ Working (masterplan URL patterns adopted 24 Dec 2026)

### 18. Performance and accessibility — ✅ Accessibility / 🟡 performance unmeasured
- axe: no violations on 21 pages. No load test or Core Web Vitals measurement yet; hero clips total ~5.7 MB but only the first preloads.

## Defects found during this audit

| # | Defect | Severity | Status |
|---|---|---|---|
| D1 | Vendor profile pages always say "no reviews yet", even when published reviews exist in the database | Medium | Fixed 24 Dec 2026 |
| D2 | Ticket sales windows (`sales_start`/`sales_end`) are enforced by the database but cannot be set from the organiser screen | Medium | Fixed 24 Dec 2026 |
| D4 | Daily (not 5-minute) clean-up of expired holds and stuck payments, because of the free Vercel plan | Low | Open — needs Vercel Pro |

## Decisions that need the owner's approval

1. **Commission rates.** The site uses 12% services, 6% tickets, 8% founding. The masterplan suggests 10% services, 8–10% venues, 5–8% tickets. Both are assumptions; the rates are already configurable in the admin Fees screen, but the defaults must be chosen.
2. **URL change — approved and done 24 Dec 2026.** Moved to `/providers/{category}/{name}`, `/venues/{town}/{name}` and `/events/{town}/{name}` (with permanent redirects). Safe before launch; recommended.
3. **Paid plans.** Vercel Pro (commercial use, frequent clean-up job) and Supabase Pro (no pausing, backups).
4. **Payment go-live.** Safaricom Daraja production approval; Paystack business activation.
5. **WhatsApp.** Requires a WhatsApp Business account and a provider (Meta Cloud API or a reseller) with message-template approval.
