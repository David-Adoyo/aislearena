# Aisle & Arena

A premium, global platform to plan events, hire event professionals and sell tickets. Built with Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS v4.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests (money, fees, ledger, payouts, credentials, SEO, i18n)
npm run typecheck
npm run build
```

## What's here

- **Discovery**: 25 service categories in 10 groups, category × city pages, venues, 50 cities in 36 countries across 5 regions, city guides.
- **Ticketing**: event pages with all-in prices, ticket selection, a sandbox checkout (hold timer, local payment methods, QR preview), add-to-calendar and share.
- **Planning**: a budget and checklist planner for 8 occasions (saved in the browser).
- **Content**: guides, inspiration, how it works, trust and safety, pricing, help, legal shells.
- **Two languages**: English and Kiswahili. English URLs have no prefix; Kiswahili is under `/sw`. Old `/fr`, `/es`, `/pt` and `/ar` links redirect to English (see `docs/adr/0005-english-and-kiswahili-only.md`).
- **SEO**: hreflang and canonicals, sitemap with alternates, robots, structured data (Organization, WebSite and SearchAction, Event, Article, FAQPage, BreadcrumbList, ItemList, City), Open Graph images, a noindex rule for thin pages.

- **Platform** (needs `DATABASE_URL`): sign-in by email code; customer account (event workspace, enquiries, bookings, tickets and transfers); vendor portal; organiser portal; gate scanner (`/scan`); pay pages; admin and finance back office (`/admin`); grounded planning assistant (`/plan/assistant`).

See `docs/` for the decisions (ADRs), environment variables (`docs/env.md`), the stage report, SEO rules, placeholders, integrations and backlog.

## Run the platform locally

You need Postgres 15+ (the scripts default to `127.0.0.1:54322`, user `postgres`).

```bash
npm run db:reset                       # create aisle_arena and apply supabase/migrations
DATABASE_URL=postgres://postgres@127.0.0.1:54322/aisle_arena npm run db:seed
DATABASE_URL=postgres://postgres@127.0.0.1:54322/aisle_arena APP_ENVIRONMENT=development npm run dev
```

Sign in at `/sign-in` with a sample account. Without an email provider the one-time code is shown on screen.

| Account | Role |
|---|---|
| `customer@demo.aisleandarena.test` | Customer with a sample wedding |
| `vendor@demo.aisleandarena.test` | Owner of Lens & Light Studio (Sample) |
| `organiser@demo.aisleandarena.test` | Owner of Nairobi Sound Society (Sample), gate staff |
| `finance@demo.aisleandarena.test` | Finance (maker) |
| `ops@demo.aisleandarena.test` | Operations and second approver |
| `admin@demo.aisleandarena.test` | Super admin |

Payments use the sandbox provider outside production: on the pay page, choose the outcome to simulate.

## Tests

```bash
npm test                               # unit
npm run test:db                        # database integration (recreates aisle_arena_test)
node tests/e2e/marketplace-and-tickets.js   # end-to-end, against a running server on :3100
node tests/e2e/organiser-and-transfers.js   # (reseed first: it creates a dated event)
```

## Sample content

Sample businesses and events exist only so the design can be reviewed. They are labelled "Sample", set to noindex, left out of sitemaps and structured data, and **switched off in Vercel production**. You can override this with `NEXT_PUBLIC_DEMO_CONTENT=on|off`.

## Environment

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical origin (default and live: `https://aislearena.co.ke`) |
| `NEXT_PUBLIC_DEMO_CONTENT` | `on` / `off` to override sample-content gating |
| `RESEND_API_KEY`, `LEADS_INBOX` | Deliver enquiries, applications and sign-ups by email. Without them, they are logged on the server |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | Search console verification |

Platform variables (database, sessions, ticket signing, M-Pesa, cron) are in `docs/env.md`.
