# Aisle & Arena — Product requirements

*Source: masterplan prompt v2 (sections 2–12), adapted to the Kenya-first launch. Status per requirement is tracked in `AISLE_ARENA_TECHNICAL_AUDIT.md`.*

## Vision
A trusted event-commerce platform for Kenya: customers find and book event professionals and venues, organisers publish events and sell tickets, and the platform earns commission on every successful transaction. Built to expand across East Africa.

## Pillars
1. **Event services marketplace** — photographers, caterers, décor, sound, MCs and 30+ other categories, with packages, quotes and deposits.
2. **Venue marketplace** — venues with capacity, amenities, pricing and date availability.
3. **Event discovery and ticketing** — public event pages, tiered tickets, QR entry, transfers and refunds.
4. **Planning and booking management** — a workspace per celebration (guests, budget, tasks, collaborators) linked to bookings.

## Roles
| Role | Must be able to |
|---|---|
| Customer | Register; search by location, date, category and budget; compare; request quotes; pay deposits and balances; buy and hold tickets; get notifications; review completed services; save favourites |
| Service provider | Register a business; verify; build a profile and portfolio; set services, prices, areas and availability; handle enquiries and quotes; accept/decline; get paid; see analytics; reply to reviews |
| Venue owner | Everything a provider can, plus capacity, amenities, facilities, directions and a date calendar |
| Event organiser | Create and publish events; set ticket tiers with prices, quantities and sales windows; promo and complimentary tickets; attendees; scan at the gate; refunds; sales reports |
| Administrator | Manage all accounts, verification, categories, listings, events, bookings, payments, commissions, settlements, refunds, disputes, reviews, promotions, settings and analytics, under role-based access |

## Booking journey (required)
Discover → choose service → choose date → request → provider notified → accept/decline/clarify → quote → customer accepts → payment (deposit or full) → confirmed → both notified → tracked → completed → review. Also: instant booking where suitable, rescheduling, cancellation by policy, refund requests and disputes. Double bookings must be prevented on the server.

## Ticket journey (required)
Event → tier → quantity → attendee details → payment → confirmation → digital tickets with unique number, event, tier, attendee, payment status and validation status. Must prevent duplicate purchases, overselling, duplicate scans, unauthorised scanning, and entry on unpaid or refunded tickets.

## Payments (required)
M-Pesa Daraja (STK Push, callbacks, reconciliation, references, refunds where supported) and cards through a provider abstraction. Payment success is only accepted from server-side verification. Separate records for customer payments, platform revenue, provider and organiser earnings, pending and completed settlements.

## Commercial
Commission per booking, per venue reservation and per ticket; featured listings; premium subscriptions; event promotion. Rates configurable by category, provider and transaction type, with founding rates. All fees shown before checkout.

## Trust
Business, identity, venue and organiser verification; verified reviews from completed bookings only; reporting; disputes; refund policies; fraud and suspicious-transaction signals.

## Communication
In-app, email, SMS and WhatsApp; templates, preferences and delivery logs; reminders before events.

## Non-functional
- Mobile-first, WCAG 2.1 AA, English and Kiswahili.
- SEO: one public page per provider, venue and event with structured data.
- Security: RLS on all data, least-privilege functions, staff two-step verification, audit logs, Kenya Data Protection Act compliance.
