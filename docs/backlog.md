# Backlog

Built: database, auth (email, phone, Google, staff two-step), portals, payments sandbox and
Daraja provider, ledger, ticketing, offline scanner, reserved seating, refunds, payouts,
reconciliation, admin, plans and sponsored placements, media uploads, map, planning
assistant, Supabase and Vercel deployment. See `docs/stage-report.md`.

Launch blockers and owner decisions are in `docs/launch-checklist.md`.

Still to build:
- Card provider integration once one is chosen; M-Pesa B2C for payouts.
- Translations of signed-in screens, help, guides and legal (or narrow to English and Swahili).
- k6 load tests, Lighthouse CI budgets, pgTAP role matrix.
- Nonce-based CSP (currently `'unsafe-inline'`).
- AI model behind the planning assistant (rules-based today).
- Per-vendor and per-category share images; Arabic-capable share-image fonts.
