# Aisle & Arena

A premium, global platform to plan events, hire event professionals and sell tickets. Built with Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS v4.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests (money, fees, dates, SEO, slugs, i18n)
npm run typecheck
npm run build
```

## What's here

- **Discovery**: 25 service categories in 10 groups, category × city pages, venues, 50 cities in 36 countries across 5 regions, city guides.
- **Ticketing**: event pages with all-in prices, ticket selection, a sandbox checkout (hold timer, local payment methods, QR preview), add-to-calendar and share.
- **Planning**: a budget and checklist planner for 8 occasions (saved in the browser).
- **Content**: guides, inspiration, how it works, trust and safety, pricing, help, legal shells.
- **Six languages**: English, French, Spanish, Portuguese, Arabic (right-to-left) and Swahili. English URLs have no prefix; the others are `/fr`, `/es`, `/pt`, `/ar` and `/sw`.
- **SEO**: hreflang and canonicals, sitemap with alternates, robots, structured data (Organization, WebSite and SearchAction, Event, Article, FAQPage, BreadcrumbList, ItemList, City), Open Graph images, a noindex rule for thin pages.

See `docs/` for the decisions (ADRs), SEO rules, placeholders, integrations and backlog.

## Sample content

Sample businesses and events exist only so the design can be reviewed. They are labelled "Sample", set to noindex, left out of sitemaps and structured data, and **switched off in Vercel production**. You can override this with `NEXT_PUBLIC_DEMO_CONTENT=on|off`.

## Environment

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical origin (default `https://aisleandarena.com`) |
| `NEXT_PUBLIC_DEMO_CONTENT` | `on` / `off` to override sample-content gating |
| `RESEND_API_KEY`, `LEADS_INBOX` | Deliver enquiries, applications and sign-ups by email. Without them, they are logged on the server |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | Search console verification |
