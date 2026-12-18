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
Generated with Figma AI (`gpt-image-2.5-flare`, prompts written like a camera JPEG: one close
subject, named camera and lens, "no illustration, no CGI"). Generated people are not real
individuals and must never be presented as real vendors, customers or reviews.

**Rule: one photo, one place.** `config/photos.ts` maps each *slot* to its own file — a page
section (`home.hero`) or one thing on the site (`occasion.<slug>`, `category.<slug>`,
`vendor.<slug>`, `event.<slug>`, `guide.<slug>`, `city.<slug>`, `organiser.<slug>`,
`how.<role>`, `apply.<kind>`). A thing shows the same photo on its card and its own page, but no
file is shared between slots; `tests/photos.test.ts` fails if one is. A slot without a photo
shows a plain brand panel with a small camera mark — never drawn artwork. Real listings show only
their owners' uploads.

Every file was checked at full size; anything that looked illustrated was discarded.

### Slots still waiting for a photo
- Homepage: `home.tickets`, `home.highlight.compare`, `home.highlight.pay`,
  `home.highlight.offline`, `home.highlight.seating`, `home.highlight.dashboard`,
  `home.path.planners`, `home.path.professionals`, `home.path.organisers`.
- Occasions: traditional-ceremony, corporate, conference, baby-shower, graduation, private-dinner.
- Events: sample-diani-beach-festival, sample-nairobi-climate-summit, sample-benga-night-kisumu,
  sample-mombasa-swahili-food-fest.
- Categories (all 25): wedding-planners, event-planners, corporate-event-planners, wedding-venues, conference-venues, party-venues, wedding-photographers, event-photographers, videographers, photo-booths, caterers, wedding-caterers, private-chefs, decorators, florists, lighting-designers, djs, mcs, live-bands, sound-and-lighting, tent-and-furniture-hire, cake-designers, makeup-artists, event-security, guest-transport.
- Guides (4), towns (nairobi, mombasa, kisumu, nakuru, naivasha, eldoret, diani, nanyuki),
  organisers (sample-nairobi-sound-society, sample-coast-live, sample-summit-collective,
  sample-lakeside-arts), `how.planners`, `how.vendors`, `how.organisers`, `apply.vendor`,
  `apply.organiser`.
