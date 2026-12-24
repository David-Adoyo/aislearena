# SEO playbook — Aisle & Arena

Goal: rank at the top of Google Kenya for ticketing ("sell tickets online Kenya", "events in Nairobi",
"buy tickets M-Pesa") and event booking ("wedding venues Nairobi", "event planners Kenya").

No one can guarantee a first-place ranking. What the site can do is be the best answer on the page
and technically flawless; the rest comes from real listings, links from other sites and time.

## What is built (24 December 2026)

**Pages that target searches**

| Page | Main searches |
|---|---|
| `/` | event tickets Kenya, event booking Kenya |
| `/sell-tickets` (old `/organise` redirects with a 308) | sell tickets online Kenya, M-Pesa ticketing, event ticketing platform Kenya |
| `/events`, `/events/<town>`, `/events/<type>` | events in Kenya, events in Nairobi, concerts Nairobi |
| `/<category>` (25 of them) | wedding venues Kenya, event photographers, caterers… |
| `/locations/<town>` | event venues Nairobi, events Mombasa |
| `/guides/how-to-sell-event-tickets-online-in-kenya` | how to sell tickets online in Kenya |
| `/guides/how-to-choose-a-wedding-venue-in-nairobi` | wedding venues Nairobi, how to choose a wedding venue |

Every page exists in English and Kiswahili (`/sw/...`) with `hreflang` tags.

**Technical**
- One canonical address per page on `https://aislearena.co.ke`; www and the vercel.app address redirect (308).
- Sitemap at `/sitemap.xml` lists only indexable pages; `robots.txt` keeps account, checkout and admin areas out.
- Structured data: Organization (PNG logo, contact points, Kenya), WebSite with site search, FAQPage
  (home, events, sell tickets, categories), BreadcrumbList, Service (ticketing), Article (guides),
  Event/MusicEvent with offers, sale dates and availability, EventVenue / ProfessionalService with ratings
  (only from real reviews), ItemList of real events.
- Sample listings and pages with too few real listings are `noindex` until they fill up.
- Homepage speed: hero shows a 1280px WebP first and loads video after the page; off-screen sections are
  skipped until scrolled to. Mobile Lighthouse SEO 100, accessibility 100.
- IndexNow key at `/ab4d001fd97612be2b96a79ba8319b53.txt`; `npx tsx scripts/indexnow.ts` submits the
  sitemap to Bing and other IndexNow engines.

## What you need to do (in order of impact)

1. **Google Search Console.** Add the domain property `aislearena.co.ke` (DNS TXT record at HostPinnacle)
   or the URL-prefix property with the HTML tag: put the code in Vercel as `GOOGLE_SITE_VERIFICATION`.
   Then submit `https://aislearena.co.ke/sitemap.xml`.
2. **Bing Webmaster Tools.** Import from Search Console, or set `BING_SITE_VERIFICATION` in Vercel.
   Then run `npx tsx scripts/indexnow.ts`.
3. **Google Business Profile** for Aisle & Arena (Nairobi, service-area business). It feeds the map pack
   for "event ticketing Nairobi" style searches.
4. **Real listings.** Sample content is hidden from search. Each real venue, professional and event adds an
   indexable page; category and town pages become indexable once they have enough real listings
   (`minListingsForIndex` in `config/site.ts`). Events get Google's event rich results automatically.
5. **Links from other sites.** The biggest ranking factor you control off-site:
   - Ask every organiser to link "Get tickets" to their event page on aislearena.co.ke.
   - Ask listed venues and professionals to link to their profile ("Book us on Aisle & Arena").
   - Kenyan directories, chambers of commerce, wedding and event blogs, local press about launches.
   - Partnerships with venues and festivals ("official ticketing partner").
6. **Social profiles.** Create them, then set `NEXT_PUBLIC_SOCIAL_LINKS` in Vercel (comma-separated
   full URLs). They are added to the Organization data only when set; unconfirmed handles are never published.
7. **Reviews.** Real, verified reviews show as star ratings in results once a business has
   `minReviewsToShowRating` of them.

## Keep doing

- One guide a month answering a real question (pricing structure, checklists, how-tos). No invented prices or statistics.
- Run `npx tsx scripts/indexnow.ts` after big content changes.
- Watch Search Console → Pages (indexing problems) and → Performance (which searches bring visitors);
  improve the pages that show up on page 2.
- Keep mobile Lighthouse performance above 85 and SEO at 100 after every redesign.
