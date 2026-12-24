# Aisle & Arena — Testing report

*Run 24 December 2026.*

| Suite | Command | Result |
|---|---|---|
| Unit tests (fees, money, i18n, SEO, photos uniqueness, TOTP, Paystack with mocked API, ticket costing, engines) | `npx vitest run` | ✅ 74 passed |
| Database integration (RLS, function privileges, orders, refunds, ledger balance, vendor ticket sales, recap photos, staff directory, staff codes hidden) | `TEST_DATABASE=1 npx vitest run tests/integration` | ✅ 29 passed (last full run 20 Dec; no schema changes since) |
| Type check | `npx tsc --noEmit` | ✅ Clean |
| Accessibility (axe-core, WCAG 2.1 AA) on 21 public pages incl. `/demo` and Kiswahili | scratch script | ✅ No violations |
| Phone overflow (390 px) on home, demo, events | Playwright | ✅ 0 px overflow |
| End-to-end: marketplace and tickets; organiser and transfers; vendor ticket sales | `node tests/e2e/*.js` | ✅ Passed against production (20 Dec) |
| Live email | Sign-in code to the super admin | ✅ Delivered via Resend |
| Hero videos play and rotate | Playwright against production | ✅ |

## Not yet tested
- Real payments: M-Pesa Daraja (sandbox or live) and Paystack test mode with a real key.
- Load: concurrent checkout on one ticket tier; booking contention.
- Backup restore drill.
- Core Web Vitals on mobile networks.
- SMS and Google sign-in (no provider keys).
