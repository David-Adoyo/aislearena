# ADR 0005: English and Kiswahili only

Date: 20 December 2026 · Status: accepted · Supersedes the language part of ADR 0001 and ADR 0004

## Decision

The site offers two languages: English (no URL prefix) and Kiswahili (`/sw`). French, Spanish, Portuguese and
Arabic are removed.

## Why

The launch is Kenya-only (ADR 0004). English and Kiswahili cover that market, and every extra language has to
be translated, reviewed by a native speaker and kept in step with each copy change. Two languages let the
remaining translation work go into Kiswahili, starting with the signed-in screens, help, guides and legal pages.

## Consequences

- `i18n/config.ts` lists `en` and `sw`; the other dictionaries, the Arabic font and the Arabic style rules are
  gone. Category and occasion names keep English and Kiswahili only.
- Old `/fr/…`, `/es/…`, `/pt/…` and `/ar/…` addresses return a permanent (301) redirect to the same page in
  English, so shared links and search results keep working (`proxy.ts`, `retiredLocales`).
- hreflang and the sitemap list English and Kiswahili only.
- The routing still supports more prefixed languages: adding one means adding it to `locales` and adding a
  dictionary.

## Update, 24 Dec 2026
Signed-in customer screens are translated with a phrase book keyed on the English text (`i18n/app-sw.ts`, `lib/app-i18n.ts`), so English stays readable in the code and a missing phrase falls back to English. Account addresses stay unprefixed and follow a remembered-language cookie; business, organiser and admin portals remain English for now.
