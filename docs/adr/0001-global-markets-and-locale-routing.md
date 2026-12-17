# ADR 0001: Global markets and locale routing

**Status:** accepted. **Supersedes:** the masterplan's "Kenya-first, single market" launch decision, at the owner's request for a global, all-inclusive site.

## Decision
- Six UI languages at launch (en, fr, es, pt, ar with RTL, sw). English is unprefixed.
- Market (country) and language are independent. Country comes from edge geolocation into a cookie and only sets client-side defaults. The URL never changes, so static generation and SEO stay intact.
- We suggest a language with a dismissible banner and never redirect automatically.
- 36 countries and about 50 cities are configured with currency, time zone, dialling code and local payment methods. Kenya remains the default market (`defaultCountry = "KE"`).
- Editorial long-form content (guides, help, legal) is English-only until it is professionally translated. It canonicalises to English.

## Consequences
Adding a market means adding config, not code. Thin-page indexing rules stop hundreds of city × category pages from being indexed before they have real supply.
