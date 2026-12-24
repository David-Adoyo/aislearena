# Aisle & Arena — Implementation tracker

*Updated 24 December 2026.*

## Completed (recent)
- Reminders and notification settings: event reminder the day before, payment reminders (3 days before and on the due day), booking reminders 2 days before (customer and business owners/admins); each sent once; never to sample data; Account → Notifications with per-reminder and per-channel choices, marketing consent recorded, and a log of recent messages. Migration 0024 must be applied on Supabase (pending: the saved Supabase key now belongs to another account)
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
- Next: apply migration 0024 on Supabase; WhatsApp channel once a provider is chosen

## Pending
- Phase 5 ticketing: event-level terms and conditions (group tickets already work via "admits N")
- Masterplan URL structure with redirects
- Venue amenities, directions and availability calendar
- Venue commission as its own fee kind
- Analytics dashboard
- Notification preferences, event reminders
- Kiswahili for signed-in screens, guides, help and legal pages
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
