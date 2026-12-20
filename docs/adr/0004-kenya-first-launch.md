# ADR 0004 — Launch in Kenya only

Status: accepted (supersedes the market scope in ADR 0001)

## Decision
The owner decided to "start lean in Kenya". The public site now lists only Kenya
and Kenyan towns (Nairobi, Mombasa, Kisumu, Nakuru, Naivasha, Eldoret, Diani,
Nanyuki). Every sample business and event is Kenyan and priced in KES. Copy that
promised "five continents" now speaks to Kenya.

## What stays
- The six interface languages (English, Kiswahili, French, Spanish, Portuguese, Arabic). Superseded by ADR 0005: English and Kiswahili only.
- The multi-country data shape (`config/markets.ts`, currency columns, locale
  routing), so another market can be added by adding a country and its cities.
- Database tables still accept other currencies; plan prices seeded in other
  currencies are unused.

## Live data
Non-Kenyan sample rows were deleted from the Supabase project and the Kenyan
samples seeded with `SUPABASE_PROJECT_REF=<ref> npx tsx scripts/seed.ts`.
