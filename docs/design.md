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
Generated with Figma AI (model `gemini-3.1-flash-image`) as photorealistic, candid shots of
people. Files are in `public/photos/`. Generated people are not real individuals and must never
be presented as real vendors, customers or reviews. Cards without a photo fall back to brand
"plates" (`components/plate.tsx`); pass `photo="/photos/…"` to `Plate` to use an image.

Wanted next (Figma credits ran out; Canva's generator returned errors): a festival crowd, a
wedding photographer at work, catering, a floral installation, a DJ, a traditional ceremony, a
venue hall, a rooftop terrace, a private dinner, and a birthday.
