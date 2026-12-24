# Aisle & Arena — Implementation roadmap

Prioritised from the technical audit by business impact, dependencies, security and launch readiness. Phases follow section 17 of the masterplan; phases 1, 2 and most of 4 and 6 are already done, so work starts where the gaps are.

## Execution sequence

| Order | Phase | Work | Why now | Depends on |
|---|---|---|---|---|
| 1 | 1 Discovery & audit | Technical audit, documents, tracker | Done 24 Dec 2026 | — |
| 2 | 3 Marketplace | Show real reviews on profiles (D1); search filters (budget, rating, verified), sorting; saved favourites; recently viewed; related services | Discovery and trust drive bookings; D1 hides earned reviews | — |
| 3 | 5 Ticketing | Sales windows per tier (D2), complimentary and group tiers, attendee names per ticket, event terms | Ticketing is the first revenue line organisers will try | — |
| 4 | 3 Marketplace | Masterplan URLs: `/providers/{category}/{name}`, `/venues/{town}/{name}`, `/events/{town}/{name}` with 301s from old URLs | Must happen before launch and indexing | Owner approval (decision 2) |
| 5 | 3 Venues | Venue fields (amenities, facilities, directions), availability calendar on top of `resources`/`resource_blocks` (no-overlap constraint already in the database) | Venue bookings need date-level availability to prevent double bookings | — |
| 6 | 6 Payments | Paystack test key in Vercel and a real test-mode run; Daraja sandbox STK Push run; venue commission as its own fee kind | Critical for launch; nothing earns until payments are live | Paystack account; Safaricom Daraja app |
| 7 | 7 Admin | Analytics dashboard: marketplace (GMV, bookings, conversion), financial (commission, ticket fees, payouts pending), growth (sign-ups, active providers) | Owner needs numbers from day one | — |
| 8 | 4 Communication | Notification preferences screen; event reminders via the daily job; SMS via Africa's Talking; WhatsApp after approval | Reminders reduce no-shows; SMS reaches more Kenyan users | Africa's Talking account; WhatsApp Business approval |
| 9 | 8 Launch | Load test of checkout, restore drill, Core Web Vitals, secrets rotation, switch off samples and preview mode, real KSh 10 purchase and refund | Go-live gate | Vercel Pro, Supabase Pro, live payment keys |

## Phase status

| Phase | Status |
|---|---|
| 1 Discovery and audit | ✅ Done |
| 2 Foundation and architecture | ✅ Done (Next.js, Supabase with RLS, ledger, payment abstraction, roles) |
| 3 Marketplace | 🟡 Core done; filters, favourites, venue calendar, URLs pending |
| 4 Booking and communication | 🟡 Booking done; SMS, WhatsApp, reminders, preferences pending |
| 5 Event ticketing | 🟡 Core done; sales windows, comps, groups, attendee names pending |
| 6 Payments and finance | 🟡 Built; live provider runs pending |
| 7 Administration | 🟡 Operations done; analytics pending |
| 8 Quality and launch | 🟡 Accessibility done; load, restore, performance pending |
