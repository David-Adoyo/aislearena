# Design system (v4, Kümmerlein style)

The layout and visual language follow the structure of kuemmerlein.de (captured with
Firecrawl): a bright white page, light serif headlines, small mono uppercase labels,
rounded panels and a "notched" corner with a dot. None of their logo, photos or text is
used; their yellow accent is replaced by our apricot, and their black by midnight navy.

## What we took from the reference (structure, not assets)

| Element | Reference | Aisle & Arena |
|---|---|---|
| Page | Bright white | `#FFFFFF`, with mist `#F3F3EF` panels |
| Headings | Light display serif | Instrument Serif 400 (Arabic falls back to Rubik) |
| Labels and links | Mono uppercase, dot before links | IBM Plex Mono (`.eyebrow`, `.dot-link`) |
| Hero | Inset rounded full-width photo, accent headline bottom-left, notch with a circle | Same, apricot headline on `home.hero` |
| Cards | Light grey rounded cards, notched corner with a small dot | `components/notch.tsx` on mist cards |
| Bands | Accent bar link, huge accent pill CTA, marquee panels | Apricot bar ("Sell tickets"), "Start planning" pill, professionals and features marquees |
| Footer | Inset accent panel, columns, big wordmark | Apricot rounded panel with the "Aisle & Arena" wordmark |
| Header | Logo left, mist "menu" pill right | Same, with search, account, language and Tickets |

## Tokens (`app/globals.css`)

- Colours: page white, `mist`/`mist-2`, apricot `#FECD8C`, navy `#0E1A3B`. Green, amber and red only for status messages.
- Radii: cards 30px, panels 40px.
- Fonts: `--font-display` Instrument Serif, `--font-mono` IBM Plex Mono, Inter for body text.
- Motion: `.marquee` / `.marquee-rev`, stopped for reduced-motion users.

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
- Homepage: none (all six homepage slots have photos).
- Occasions: traditional-ceremony, corporate, conference, baby-shower, graduation, private-dinner.
- Events: sample-diani-beach-festival, sample-nairobi-climate-summit, sample-benga-night-kisumu,
  sample-mombasa-swahili-food-fest.
- Categories (all 25): wedding-planners, event-planners, corporate-event-planners, wedding-venues, conference-venues, party-venues, wedding-photographers, event-photographers, videographers, photo-booths, caterers, wedding-caterers, private-chefs, decorators, florists, lighting-designers, djs, mcs, live-bands, sound-and-lighting, tent-and-furniture-hire, cake-designers, makeup-artists, event-security, guest-transport.
- Guides (4), towns (nairobi, mombasa, kisumu, nakuru, naivasha, eldoret, diani, nanyuki),
  organisers (sample-nairobi-sound-society, sample-coast-live, sample-summit-collective,
  sample-lakeside-arts), `how.planners`, `how.vendors`, `how.organisers`, `apply.vendor`,
  `apply.organiser`.
