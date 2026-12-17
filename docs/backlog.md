# Backlog

Done since the first release: database, auth, portals, payments sandbox and Daraja provider, ledger, ticketing, scanner, refunds, payouts, reconciliation, admin, planning assistant (see `docs/stage-report.md`).

- Hosted Supabase project and Vercel Preview; scheduler for `/api/cron/sweep`.
- Live Daraja test transactions; choose and integrate a card PSP; M-Pesa B2C for payouts.
- Phone OTP and Google sign-in; MFA for staff.
- Offline mode in the scanner (pack download, local verification, sync with conflict resolution); reserved seating.
- Public catalogue from the database (vendors, venues, events) instead of sample content files.
- Media uploads for listings and events; map view.
- Free/Pro plans and billing; sponsored placements with labels.
- Translate portal screens, help, guides and legal into all locales.
- pgTAP role matrix; k6 load tests; axe accessibility checks in E2E; Lighthouse CI budgets.
- Nonce-based CSP (currently `'unsafe-inline'`).
- Per-vendor and per-category OG images; RTL-capable OG fonts.
