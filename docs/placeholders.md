# Placeholders to replace before launch

| Item | Where | Notes |
|---|---|---|
| Production domain | `NEXT_PUBLIC_SITE_URL`, `config/site.ts` | Confirmed: `aislearena.co.ke` |
| Contact email | `config/site.ts` (`site.email` info@aislearena.co.ke, `site.supportEmail` support@aislearena.co.ke) | Set; both inboxes must be monitored |
| Social profiles | `config/site.ts` (`site.social`) | Only list profiles that exist (used in `sameAs`) |
| Commercial terms | `config/site.ts` (`commercial`) | 12% service commission, 6% ticket fee, founding 8% for 6 months and founding ticket fee 4% for 6 months: **confirmed 31 Dec 2026** |
| Legal documents | `app/[lang]/legal/[doc]` | Plain-language commitments only. Full text needs counsel per market |
| Card PSP `{{CARD_PSP}}` | `modules/payments/providers` | Card payments run only in the sandbox |
| M-Pesa `{{MPESA_SHORTCODE}}`, `{{MPESA_GO_LIVE_STATUS}}` | env vars (`docs/env.md`) | Daraja provider implemented, untested |
| SMS provider `{{SMS_PROVIDER}}` | `lib/server/notify.ts` | SMS templates are recorded, not sent |
| AI provider `{{AI_PROVIDER}}` | `modules/ai/planner.ts` | Assistant runs as deterministic rules |
| Real listings and events | `lib/data.ts` | Public catalogue still reads sample content; portal-created events are database-backed |
| Operational settings | `platform_settings` table (migration 0001) | Hold minutes, transfer cut-off ({{TRANSFER_CUTOFF_HOURS}}), payout hold ({{SERVICE_PAYOUT_HOLD_DAYS}}), ticket settlement ({{TICKET_SETTLEMENT_DAYS}}), payout cool-off ({{PAYOUT_DETAILS_COOLOFF_HOURS}}), dual-approval thresholds, review window ({{REVIEW_WINDOW_DAYS}}), guest checkout ({{GUEST_CHECKOUT}}) |
| Tax `{{VAT_REGISTERED}}`, `{{WHT_RATE}}` | `tax_rules` (inactive) | Needs a tax adviser |
| Founding programme `{{FOUNDING_COMMISSION}}`, `{{FOUNDING_PERIOD_MONTHS}}` | `config/site.ts`, `fee_rules` | 8% for 6 months from organisation creation |
| Ticket signing key | `TICKET_SIGNING_PRIVATE_KEY` | Required in production |
| Search console verification | env vars | See README |
