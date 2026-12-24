# Aisle & Arena — Business model

All rates below are **assumptions to test**, not confirmed market rates. They are stored as configuration (`config/site.ts` defaults and `fee_rules` in the database, editable at `/admin/fees` by category, organisation and promotion) and shown to customers before checkout.

## Revenue streams
| Stream | How it earns | Current default | Masterplan suggestion | Status |
|---|---|---|---|---|
| Service bookings | Commission on each completed booking, taken from the provider's payout | 12% | 10% | Live in ledger |
| Founding providers | Reduced commission for the first 6 months | 8% | "Introductory rate" | Live |
| Venue bookings | Commission per confirmed reservation | Same as services (12%) | 8–10% | Needs its own fee kind |
| Event tickets | Per-ticket fee; organiser chooses buyer pays, absorbs, or price-inclusive | 6% | 5–8% | Live, with costing calculator |
| Featured listings | Paid placement, always labelled "Sponsored" | Priced in `promotion_prices` | Same | Live |
| Premium plans | Monthly Pro plan for providers and organisers | Priced in `plans` | Optional subscription | Live (test payments) |
| Event promotion | Paid visibility on home and town pages | Priced in `promotion_prices` | Same | Live |

## Money flow
Customer pays → platform clearing account → on completion (bookings) or after the event (tickets) the ledger moves the seller's share to "payable" and commission to "platform revenue" → payout to M-Pesa or bank. Card processing fees are a platform expense. Every movement is a balanced, immutable journal.

## Decisions needed
1. Final default rates per stream (see table).
2. Whether founding providers also get a lower ticket fee.
3. Payout timing after events (e.g. 3 working days) and who carries chargebacks.
4. VAT treatment of commission and eTIMS invoicing (tax adviser).
