# Launch checklist (Kenya)

Status on 20 December 2026. "Owner" means it needs a decision, an account or a
signature from the business; "Build" means it is code work.

## 1. Accounts and keys (owner)

| Item | Why it blocks launch | Where it goes |
|---|---|---|
| Domain: done — https://aislearena.co.ke (24 Dec 2026) | Canonical URLs, sitemap, email sending domain | www and aislearena.vercel.app forward to it; `NEXT_PUBLIC_SITE_URL` and `APP_URL` set |
| Vercel Pro plan | Hobby is for non-commercial use only; ticket sales are commercial. Pro also allows the 5-minute sweep cron | Vercel billing; then set the cron in `vercel.json` to `*/5 * * * *` |
| Supabase Pro plan | Free projects pause after a week without traffic and have no point-in-time backups | Supabase billing |
| M-Pesa Daraja go-live | Real mobile-money payments | Safaricom shortcode + keys in Vercel env (`docs/env.md`) |
| Paystack account (cards) | Test key set in Vercel; a full test-card purchase on the live site succeeded on 30 Dec 2026 (KSh 1,590, Paystack fee KSh 46.11, buyer returned to their ticket). Until Daraja is set up, M-Pesa also goes through Paystack. Still needed: the business activated by Paystack, then the live key | `PAYSTACK_SECRET_KEY` in Vercel (test key first, then live) and the webhook URL in the Paystack dashboard (`docs/env.md`) |
| ~~Resend API key + verified sending domain~~ **Done 24 Dec 2026** | aislearena.co.ke verified in Resend; a sending-only key is in Vercel; mail goes from info@aislearena.co.ke (test sign-in code delivered) | `RESEND_API_KEY`, `EMAIL_FROM`, `LEADS_INBOX` set in Vercel |
| Africa's Talking account | Phone sign-in codes and SMS notices | `AT_USERNAME`, `AT_API_KEY` |
| Google OAuth client | "Continue with Google" | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Contact inbox and real social profiles | Shown on the site and in search data | `config/site.ts` |

## 2. Business and legal (owner)

- [x] Fees confirmed by the owner on 31 Dec 2026: 12% commission on bookings, 8% for founding businesses for their first 6 months, 6% per paid ticket; founding organisers pay 4% per ticket for their first 6 months (owner decision 31 Dec 2026, migration 0029 applied on Supabase). Every business that signs up is a founding member while the programme is open; to close it, set `organisations.founding_member` default back to false.
- Ticketing terms for sellers: settlement window after an event (`ticket_settlement_days`), who carries refunds and chargebacks,
  (founding organisers pay 4% per ticket for 6 months, then 6%).
- Seller vetting: verification before a business's first event goes on sale is enforced by event review; decide whether ID or
  business registration is required before payouts (today payouts need verification level "identity" or above).
- Event liability: public liability insurance, venue licences and county event permits are the seller's responsibility; say so in the seller terms.
- Lawyer review of Terms, Privacy (Kenya Data Protection Act 2019), Cookies and Refund policy.
- Register with the Office of the Data Protection Commissioner if required.
- Tax adviser: VAT registration, withholding, KRA eTIMS invoicing (tax rules are switched off until then).
- Operational settings in `platform_settings`: hold times, payout holds, transfer cut-off, review window.
- Onboard founding vendors and the first organisers, so the site has real listings.

## 3. Content (owner + build)

- Logo and favicon redesign (Canva allowance resets 1 January 2027; a vector version can be drawn now).
- Remaining photos: scheduled with Figma for 19 December (list in `docs/design.md`).
- Languages: decided — English and Kiswahili only (ADR 0005). Customer account, sign-in, checkout and payment screens are in Kiswahili (24 Dec 2026); help, guides and legal pages are still English-only. Have a native Kiswahili speaker review `i18n/app-sw.ts` and the public dictionary before launch.

## 4. Switch to production (build, once 1 and 2 are done)

1. Set `NEXT_PUBLIC_DEMO_CONTENT=off` (sample listings disappear) and `APP_ENV=production`.
2. Set `TICKET_SIGNING_PRIVATE_KEY` for production, rotate `SESSION_SECRET` and `CRON_SECRET`.
3. Point payments at live Daraja and the live Paystack key; run one real KSh 10 ticket purchase and refund on each.
4. Delete the test order, booking and payout request left by the end-to-end run.
5. Submit the sitemap in Google Search Console; add the verification variables.
6. Remove `SUPABASE_DB_PASSWORD` and `SUPABASE_ACCESS_TOKEN` from the Claude Default environment.

## 5. Checks done

- Unit tests (69), database tests (26 when a database is available), three end-to-end journeys (marketplace and tickets,
  organiser and transfers, vendor ticket sales).
- Ticketing for service providers: a business turns on ticket sales in its own account (`/business/<org>/tickets`), prices
  tickets with the costing calculator, and sees buyers paid, platform commission and its share per event. Commission is booked
  on every paid ticket in all three fee models and the report is tested against the ledger.
- Paystack card adapter: hosted checkout, verify-before-paid, signed webhooks, refunds. Run against Paystack's test
  system on 30 Dec 2026 with the business's test key: payment page created in KES, a test-card payment read as paid
  with its fee, and a partial refund accepted. Fixed along the way: Paystack calls an unfinished payment "abandoned",
  which the site had treated as cancelled; it now stays pending until the ticket hold expires.
- Staff directory (super admin, operations, support): all accounts, organisers and businesses, bookings and ticket
  orders at `/admin/accounts`, `/admin/organisations`, `/admin/bookings`, `/admin/orders`. Staff sign-in codes are
  never shown on screen, so staff accounts need email (Resend) or SMS working before anyone can sign in to them.
- Post-event photos: organisers add up to 60 photos under "After the event" once the event has started; they show in a
  "From the event" gallery on the public event page.
- Accessibility: axe (WCAG 2.1 AA) on 18 public pages, no violations.
- Security: database functions locked to the server role; CSP, HSTS and other headers set.

## 6. Checks still to run

- Load test of ticket checkout (k6) before the first big on-sale.
- Backup restore drill on Supabase Pro.
- Lighthouse performance budget on mobile.
- Nonce-based CSP (today scripts are allowed inline; switching makes every page dynamic, so it is a trade-off).

## Reminders
- [x] Migration `0024_reminders.sql` applied on Supabase (24 Dec 2026).
- [x] Migration `0026_ticket_branding.sql` applied on Supabase (28 Dec 2026).
- [x] Migration `0027_email_automations.sql` applied on Supabase (28 Dec 2026).
- [ ] Reminders run with the daily job at 03:00 UTC (06:00 in Nairobi). Text-message reminders start once Africa's Talking is connected.

## Search engines

See `docs/seo-playbook.md`: verify Google Search Console and Bing, submit the sitemap, run `npx tsx scripts/indexnow.ts`, create a Google Business Profile, and set `NEXT_PUBLIC_SOCIAL_LINKS` once social accounts exist.

- [x] `supabase/migrations/0028_ticket_qr_text.sql` applied on Supabase (30 Dec 2026): QR centre text is on.
