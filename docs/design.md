# Design system (v4, Kümmerlein style)

The layout and visual language follow the structure of kuemmerlein.de (captured with
Firecrawl): a bright white page, light serif headlines, small mono uppercase labels,
rounded panels. None of their logo, photos or text is
used; their yellow accent is replaced by our apricot, and their black by midnight navy.

## What we took from the reference (structure, not assets)

| Element | Reference | Aisle & Arena |
|---|---|---|
| Page | Bright white | `#FFFFFF`, with mist `#F3F3EF` panels |
| Headings | Light display serif | Instrument Serif 400 (Arabic falls back to Rubik) |
| Labels and links | Mono uppercase, dot before links | IBM Plex Mono (`.eyebrow`, `.dot-link`) |
| Hero | Inset rounded full-width photo, accent headline bottom-left | Same, apricot headline on `home.hero`, full rounded rectangle (no notch) |
| Cards | Light grey rounded cards, notched corner with a small dot | Full rounded rectangles; the notch was removed at the owner's request |
| Bands | Accent bar link, huge accent pill CTA, marquee panels | Apricot bar ("Sell tickets"), "Start planning" pill, professionals and features marquees |
| Footer | Inset accent panel, columns, big wordmark | Apricot rounded panel with the "Aisle & Arena" wordmark |
| Header | Logo left, mist "menu" pill right | Same, with search, account, language and Tickets |

## Tokens (`app/globals.css`)

- Colours: page white, `mist`/`mist-2`, saffron gold `#F6B72F` (the Tailwind token is still named `apricot`; it replaced apricot #FECD8C on 20 Dec 2026), deep text shade `#8A5E00`, deep plum `#4D0C61` (the token is still named `navy`; it replaced midnight navy #0E1A3B on 20 Dec 2026). Green, amber and red only for status messages.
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
- Homepage, occasions and events: none.
- Categories (14): photo-booths, private-chefs, decorators, florists, lighting-designers, djs, mcs, live-bands, sound-and-lighting, tent-and-furniture-hire, cake-designers, makeup-artists, event-security, guest-transport.
- Guides (4), towns (nairobi, mombasa, kisumu, nakuru, naivasha, eldoret, diani, nanyuki),
  organisers (sample-nairobi-sound-society, sample-coast-live, sample-summit-collective,
  sample-lakeside-arts), `how.planners`, `how.vendors`, `how.organisers`, `apply.vendor`,
  `apply.organiser`.

Generation notes: Figma `gpt-image-2.5-flare` with the camera-JPEG prompt works best for close
face-led shots; people seen from behind, hands in close-up and "documentary"/"RAW" wording often
come out drawn and must be checked at full size.

## Logo (20 Dec 2026)

After the owner's reference: a monoline saffron script "Aisle & Arena" on deep plum `#4D0C61`.
Outlines are in `components/logo-paths.ts`, generated from Sacramento (SIL Open Font License 1.1) and
drawn with a matching stroke (`LOGO_STROKE`) for the heavier monoline weight, so no font is loaded.

- Header: saffron wordmark on a plum pill (`LogoBlock`).
- Footer: large plum wordmark on the saffron footer; plum tile with the script "A" (`MonogramBadge`).
- Favicon (`app/icon.svg`), home-screen icon (`app/apple-icon.tsx`) and share images (`lib/og.tsx`): plum with the saffron script.
- Plum replaced midnight navy across the whole site on 20 Dec 2026 (Tailwind token still named `navy`); the palette is now plum and saffron.
- Email headers still use the text name; an image logo there is future work.
