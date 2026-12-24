# Aisle & Arena — Implementation tracker

*Updated 24 December 2026.*

## Completed (recent)
- Phase 3 discovery: real reviews and ratings on profiles (fixes D1), Verified badge (business documents checked), budget/rating/verified filters and sorting, saved favourites (`/account/saved`), recently viewed (on-device only)
- Technical audit and masterplan documents
- Site email through Resend (aislearena.co.ke verified; test code delivered)
- Hero event videos, Demo section, event countdowns, party styling
- Super admin directory; staff codes never shown on screen
- Paystack card provider (simulated-provider tested); post-event photo galleries
- Ticket sales from provider accounts with costing and commission reporting

## In progress
- Phase 5 ticketing: sales windows, complimentary tickets, attendee names

## Pending
- Phase 5 ticketing: sales windows in the organiser UI, complimentary and group tiers, attendee names, event terms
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
| D2 | Ticket sales windows can't be set in the organiser UI | Medium |
| D4 | Clean-up job runs daily, not every 5 minutes | Low |

## Decisions requiring approval
1. Default commission rates (current 12% / 6% / 8% founding vs masterplan 10% / 8–10% venues / 5–8% tickets)
2. Switch to masterplan URL structure with permanent redirects
3. Vercel Pro and Supabase Pro
4. Payment provider go-live (Paystack activation, Daraja production)
5. WhatsApp provider choice
