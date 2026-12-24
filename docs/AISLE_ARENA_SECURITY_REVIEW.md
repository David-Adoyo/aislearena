# Aisle & Arena — Security review

*24 December 2026. Scope: application code, Supabase database, Vercel deployment, third-party integrations.*

## Controls in place (verified)
| Control | Evidence |
|---|---|
| Row-level security on every `public` table | Migrations 0001–0019; Supabase security advisor run |
| Money and ticket functions callable only by the server role | Migration 0016; tested from outside against the live Supabase API ("permission denied") and by an automated integration test |
| Fixed `search_path` on security-definer functions | Migration 0017 |
| Passwordless sign-in codes: hashed, 10-minute expiry, at most 5 codes per address per 15 minutes (counted in the database, so it holds across server instances) | `lib/server/auth.ts`, `private.sign_in_codes` |
| Staff two-step verification (TOTP) with recovery codes; replay blocked | Migration 0013, `tests/totp.test.ts` |
| Staff sign-in codes never shown on screen, only emailed | Integration test; verified live |
| Payment success never trusted from the browser | `confirmIntent` re-queries the provider; Paystack webhooks HMAC-SHA512 checked; M-Pesa callback secret in the path |
| Idempotent webhooks and order creation | `payment_webhook_events` unique per event |
| Signed ticket QR codes (Ed25519) with credential versions | `TICKET_SIGNING_PRIVATE_KEY`; transfers and refunds bump the version |
| Audit log for staff and financial actions | `audit_logs`, `/admin/audit` |
| Preview deployments blocked from search engines | `app/robots.ts` |
| Secrets only in Vercel encrypted variables or proxy-injected network secrets | Site Resend key is sending-only and limited to aislearena.co.ke |

## Findings
| # | Finding | Risk | Action |
|---|---|---|---|
| S2 | Default cloud environment stores `SUPABASE_DB_PASSWORD` and `SUPABASE_ACCESS_TOKEN` as plain variables readable by any session | Medium | Delete them; use network secrets |
| S3 | Secrets generated during preview (session, cron, ticket signing) should be rotated before go-live | Medium | Rotate at launch; re-issue sample tickets |
| S4 | Supabase advisor still lists functions callable by signed-in users | Low — intended: they check the caller | Keep documented; re-run advisor after each migration |
| S5 | Legal pages are plain-language commitments, not reviewed text | Compliance | Lawyer review against the Kenya Data Protection Act 2019 |
| S6 | No automated dependency or secret scanning in CI | Low | Enable GitHub Dependabot and secret scanning |

## Data protection
- Personal data: names, emails, phones, attendee names, event details. Stored in Supabase (EU region, Paris).
- Consent records (`consents`), account deletion requests and data export are required under the Data Protection Act; export and self-service deletion are not yet built.
