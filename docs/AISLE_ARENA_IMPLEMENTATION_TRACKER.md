# Aisle & Arena — Implementation tracker

*Updated 24 December 2026.*

## Completed (recent)
- **Email automations, 28 Dec 2026.** Consent list (`marketing_contacts`) fed by the footer newsletter, an
  unticked checkout box and the account switch; one-click unsubscribe (page plus List-Unsubscribe headers);
  welcome series, win-back, unfinished checkout, after-event thanks/review ask, organiser and business
  onboarding, unanswered-enquiry nudge; each sent once, never to sample data, respecting consent and
  notification settings; a review form on the tickets page for attended events. Details in
  `docs/marketing-automation.md`. Migration `0027_email_automations.sql` is **not yet applied on Supabase**;
  until it is, the automations do nothing and the newsletter box emails the leads inbox as before.
- **Branded tickets (free for every organiser), 24 Dec 2026.** New "Ticket design" tab on each event:
  six colour schemes or custom background/accent colours, a 140-character message, the event's cover
  photo as a band and an uploaded logo, with a live preview. Applies to every ticket for the event,
  including ones already sold, on the buyer's tickets page and in the confirmation email. Text colour is
  picked automatically for 4.5:1 contrast and the QR code always stays black on white. Migration
  `0026_ticket_branding.sql` is **not yet applied on Supabase** (the saved key reaches another
  project). Until it is, the code falls back to the standard design and the tab says it is being
  switched on; branding turns on by itself within a minute of the migration running.
- Reminders and notification settings: event reminder the day before, payment reminders (3 days before and on the due day), booking reminders 2 days before (customer and business owners/admins); each sent once; never to sample data; Account → Notifications with per-reminder and per-channel choices, marketing consent recorded, and a log of recent messages. Migration 0024 applied on Supabase 24 Dec 2026
- Analytics: admin dashboard (marketplace, money, growth; 30 days / 90 days / 12 months / all time; last-12-months charts; sample data excluded unless asked for outside production) and a sales-over-time chart on each event's Tickets tab; figures tested against the ledger
- Availability calendar: businesses mark days unavailable or on hold (with private notes) and see bookings by date; venue profiles show free, booked, on-hold and unavailable days for the next three months, dates only (migration 0023)
- Masterplan web addresses: /providers/{category}/{name}, /venues/{town}/{name}, /events/{town}/{name}; old /vendors/ and /event/ addresses redirect permanently (308); wrong category or town in an address redirects to the right one
- Scanner name search fixed on fresh databases (migration 0022)
- Hero: hanging lights and spinning sun removed
- Phase 5 ticketing: sales open/close times per ticket type (fixes D2), complimentary tickets (team only, no fees, within capacity, excluded from sales figures), a name on each ticket at checkout
- Phase 3 discovery: real reviews and ratings on profiles (fixes D1), Verified badge (business documents checked), budget/rating/verified filters and sorting, saved favourites (`/account/saved`), recently viewed (on-device only)
- Technical audit and masterplan documents
- Site email through Resend (aislearena.co.ke verified; test code delivered)
- Hero event videos, Demo section, event countdowns, party styling
- Super admin directory; staff codes never shown on screen
- Paystack card provider (simulated-provider tested); post-event photo galleries
- Ticket sales from provider accounts with costing and commission reporting

## In progress
- Next: WhatsApp channel once a provider is chosen

## Pending
- Phase 5 ticketing: event-level terms and conditions (group tickets already work via "admits N")
- Masterplan URL structure with redirects
- Venue amenities, directions and availability calendar
- Venue commission as its own fee kind
- Analytics dashboard
- Notification preferences, event reminders
- Kiswahili for guides, help and legal pages (customer account, sign-in, checkout and payment screens done 24 Dec 2026; business, organiser and admin portals stay English)
- Load test, restore drill, Core Web Vitals

## Blocked
| Item | Blocked by |
|---|---|
| Live card payments | Paystack secret key in Vercel (`PAYSTACK_SECRET_KEY`) and business activation |
| Live M-Pesa | Safaricom Daraja app and production approval |
| SMS codes and notifications | Africa's Talking account and key |
| Google sign-in | Google OAuth client ID and secret |
| WhatsApp notifications | WhatsApp Business account and template approval |
| 5-minute clean-up job, commercial use | Vercel Pro |
| Backups and no auto-pause | Supabase Pro |
| Remaining photos | Figma AI credits (reset 1 Jan 2027) or paid generation |

## Outstanding defects
| # | Defect | Severity |
|---|---|---|
| D4 | Clean-up job runs daily, not every 5 minutes | Low |

## Decisions requiring approval
1. Default commission rates (current 12% / 6% / 8% founding vs masterplan 10% / 8–10% venues / 5–8% tickets)
2. Switch to masterplan URL structure with permanent redirects
3. Vercel Pro and Supabase Pro
4. Payment provider go-live (Paystack activation, Daraja production)
5. WhatsApp provider choice

## 24 Dec 2026 — Kiswahili for signed-in customer screens
- Account (overview, bookings, enquiries, tickets, saved, notifications, security, planning workspace), sign-in and two-step, checkout and payment pages now follow the visitor's language. Phrase book: `i18n/app-sw.ts`; translator: `lib/app-i18n.ts`; `tests/app-sw.test.ts` fails if any phrase lacks Kiswahili.
- Unprefixed account addresses follow the remembered language (`aa_lang` cookie, set only on full page loads so background prefetches cannot change it).
- Fixed: migration 0025 lets signed-in users call `auth_email()` again; 0016 had removed it, so any ticket list with a pending transfer failed. Applied on Supabase.
- Fixed: booking, enquiry and workspace pages no longer overflow on phones; wide tables are keyboard-scrollable.
- Kiswahili wording should be reviewed by a native speaker before launch.
