# Placeholders to replace before launch

| Item | Where | Notes |
|---|---|---|
| Production domain | `NEXT_PUBLIC_SITE_URL`, `config/site.ts` | Assumed `aisleandarena.com` |
| Contact email | `config/site.ts` (`site.email`) | Must be a monitored inbox |
| Social profiles | `config/site.ts` (`site.social`) | Only list profiles that exist (used in `sameAs`) |
| Commercial terms | `config/site.ts` (`commercial`) | 12% service commission, 6% ticket fee, founding 8% for 6 months: confirm |
| Legal documents | `app/[lang]/legal/[doc]` | Plain-language commitments only. Full text needs counsel per market |
| Payment providers | `config/markets.ts` (`payments`), `components/checkout.tsx` | Checkout is a sandbox. No provider is integrated |
| Real listings and events | `lib/data.ts` | Replace sample data with database queries (Supabase per masterplan) |
| Search console verification | env vars | See README |
