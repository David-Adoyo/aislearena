# SEO rules

1. **One URL per page.** English is unprefixed. `/en/*` returns a 308 redirect to the unprefixed URL. Other languages are prefixed.
2. **hreflang** on every translated page lists all six locales plus `x-default` (English). English-only content (guides, inspiration, help, legal) canonicalises to English and advertises no alternates.
3. **Geolocation never changes the URL or the HTML.** The country cookie only sets client-side defaults (currency formatting, "near you"). Crawlers see identical content in every country.
4. **Thin pages are noindex**: category × city and venues/[city] need at least `minListingsForIndex` (5) live, non-sample listings. Event facets need at least one live event. `/discover` and `/checkout` are always noindex and disallowed in robots.txt.
5. **Sample records** are noindex. They get breadcrumb JSON-LD only and never appear in the sitemap.
6. **Structured data** reflects only visible content. FAQ markup appears only where the FAQs are on the page. Event dates carry the venue's UTC offset. Offers use all-in prices.
7. **Previews** (`VERCEL_ENV` ≠ production) serve `Disallow: /`.
8. Every page has a unique title and description. Open Graph images are generated: a site card, plus per-event and per-guide cards.
