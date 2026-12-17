# ADR 0003: Postgres with row-level security via `pg`, and email one-time codes

Status: accepted

## Context

The masterplan names Supabase. The platform needs transactional money movement (double-entry ledger, holds, idempotent webhooks), strict tenant isolation between organisations, and a sign-in that works for customers across many countries without passwords.

## Decision

- **Plain Postgres, Supabase-compatible.** Migrations live in `supabase/migrations` and run on any Postgres 15+. The app talks to the database with `pg`, not the Supabase client, so money operations run in explicit transactions and call SQL functions (`create_ticket_hold`, `fulfil_ticket_order`, `accept_ticket_transfer`, ledger postings) that enforce invariants in the database.
- **Row-level security is the authorisation boundary.** User-scoped reads and writes go through `asUser(uid, fn)`, which switches to the `authenticated` role and sets the JWT `sub` claim for the transaction, so the same RLS policies apply as they would through Supabase. Service work (webhooks, sweeps, admin actions after a staff check) uses `asService`.
- **Email one-time codes, own session cookie.** Sign-in sends a 6-digit code (stored hashed, 10-minute expiry, limited attempts); the session is an HMAC-signed, HTTP-only cookie. Codes are rate limited to 5 per email per 15 minutes. No passwords are stored. Outside production, with no email provider, the code is shown on screen so previews can be reviewed.
- **Demo data is rejected by the database in production** (`app.environment` setting checked by triggers on `is_demo` rows).

## Consequences

- Switching to Supabase Auth later means mapping its user ids into `auth.users`; policies already read `auth.uid()`.
- Phone/SMS sign-in and social sign-in are not built.
- Every new table needs an RLS policy; the integration tests (`npm run test:db`) cover cross-tenant isolation for the main tables.
