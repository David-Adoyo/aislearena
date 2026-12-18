# Design system (v2, gallery style)

The layout and visual language follow the structure of the Frans Hals Museum site
(https://franshalsmuseum.nl/en, captured with Firecrawl on 17 Dec 2026). Their logo,
photography, copy and colours are **not** used. The palette is our own: midnight navy
and burgundy, per the owner's direction.

## What we took from the reference (structure, not assets)
| Pattern | Reference (observed) | Ours |
|---|---|---|
| Announcement bar | Salmon full-width strip, dismiss ×, top of page | Burgundy `#850124`, dismissible (localStorage `aa_announce_v1`) |
| Header | Transparent over the hero; white logo tile; uppercase bold nav; search; NL/EN outlined pill; filled "Order tickets"; MENU hamburger with label | Same layout. Transparent on homepages, solid navy elsewhere (`HeaderShell`) |
| Hero | Full-bleed media with large rounded bottom corners | Full-bleed photo, `rounded-b-[3rem]`, uppercase H1 overlaid, search card overlapping the edge |
| Intro | Photo left + dark card overlapping right, text + CTA | Planner photo + navy card |
| Carousels | Tall rounded photo cards (~24px), dark gradient, outlined tag top-left, uppercase title bottom, arrow controls under the row | `Carousel` + `TileLink` / `VendorCard` / `EventCard` |
| Coloured bands | Dark band with a wide feature photo card + "Learn more"; sage band with a second feature | Navy band (ticketing feature + trust), burgundy band (cities + join feature) |
| Footer | Dark, three columns, uppercase bold links, newsletter in an outlined card, rule, legal row | Same structure, plus a language row |
| Typography | Rubik; headings heavy uppercase | Rubik 400/500/700/800, self-hosted (Latin + Arabic subsets) |
| Buttons | ~12px radius, uppercase bold, filled apricot or outlined | `buttonClass` variants `primary` (navy), `gold` (apricot), `secondary` / `light` (outlined) |

Reference values extracted by Firecrawl branding (confidence about 0.6): Rubik; primary `#FECD8C`;
text `#001317`; button radius 12px; card radius 24px; card padding 40px. Spacing in our
build is approximated visually, not measured.

## Tokens (`app/globals.css`)
- `page #FAFCEE`: page ground
- `apricot #FECD8C`: action colour (buttons, accents on dark)
- `navy #0E1A3B` (alias `charcoal`): text, dark bands, header, footer
- `burgundy #850124` (alias `gold-text`, `terracotta`): interchangeable dark band, accent text, announcement
- `ivory #FFFFFF`: light cards and text on dark; `champagne #EEF1DA`: tinted surfaces; `sand #D6DBB8`: hairlines
- Radii: `md 12px` (buttons, inputs), `lg 24px` (cards), `xl 32px`
- `.display`: Rubik 800, uppercase (no case transform in Arabic)
- `.photo-fade`: navy bottom gradient for text over photos

## Photography
Generated with Figma AI as photorealistic, candid shots of people (`gemini-3.1-flash-image` for the
first three, `gpt-image-2.5-flare` for the rest). Files are in `public/photos/` and listed with alt
text in `config/photos.ts`. Generated people are not real individuals and must never be presented
as real vendors, customers or reviews.

In use: hero wedding, planner, conference, festival, wedding photographer, chef, florist, DJ,
birthday and venue hall. Where they appear:
- Homepage hero, product cards, highlight carousel, occasion cards and "Choose your path".
- Category pages (`categoryPhotos`) and occasion cards (`occasionPhotos`).
- Sample listings only: a sample vendor or event without its own photo borrows its category's or
  event type's photo (`categoryPhotos`, `eventTypePhoto()`). Real listings show only their own
  uploads and otherwise fall back to brand plates (`components/plate.tsx`).

Every result was checked at full size and anything that looked illustrated was discarded. Still
wanted (each came out illustrated after three tries): a traditional ceremony, a private dinner
party and a rooftop terrace.
