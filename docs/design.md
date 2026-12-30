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

- Colours: page white, `mist`/`mist-2`, saffron gold `#F6B72F` (the Tailwind token is still named `apricot`; it replaced apricot #FECD8C on 20 Dec 2026), deep text shade `#8A5E00`, navy `#0E1A3B`. Green, amber and red only for status messages.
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
Photos crop towards their upper third (`object-[50%_30%]` in `components/plate.tsx`) so faces
and heads are not cut off in wide frames.

### Slots still waiting for a photo
- Homepage, occasions and events: none.
- Categories: none. On 24 Dec 2026 all 25 category heroes and the birthday occasion moved to
  real Pexels photographs (free commercial licence, credited per slot in `config/photos.ts`),
  chosen as wide scenes of the service being done rather than close-up portraits, because
  portrait close-ups cropped badly in the wide heroes. Every photo that shows people now shows
  Kenyan or other African people (12 swapped the same day); photos with no people (venues, tent,
  cake, décor, car, photo-booth props, lighting) stay as they are. Swap in photos from real Kenyan
  vendors as they join.
- Guides (4), towns (nairobi, mombasa, kisumu, nakuru, naivasha, eldoret, diani, nanyuki),
  organisers (sample-nairobi-sound-society, sample-coast-live, sample-summit-collective,
  sample-lakeside-arts), `how.planners`, `how.vendors`, `how.organisers`, `apply.vendor`,
  `apply.organiser`.

Generation notes: Figma `gpt-image-2.5-flare` with the camera-JPEG prompt works best for close
face-led shots; people seen from behind, hands in close-up and "documentary"/"RAW" wording often
come out drawn and must be checked at full size.

## Logo (20 Dec 2026)

After the owner's reference: a monoline saffron script "Aisle & Arena", set on midnight navy `#0E1A3B`
(the reference's plum was tried site-wide and reverted at the owner's request). Outlines are in
`components/logo-paths.ts`, generated from Sacramento (SIL Open Font License 1.1) and drawn with a
matching stroke (`LOGO_STROKE`) for the heavier monoline weight, so no font is loaded.

- Header: saffron wordmark on a navy pill (`LogoBlock`).
- Footer: large navy wordmark on the saffron footer; navy tile with the script "A" (`MonogramBadge`).
- Favicon (`app/icon.svg`), home-screen icon (`app/apple-icon.tsx`) and share images (`lib/og.tsx`): navy with the saffron script.
- Email headers still use the text name; an image logo there is future work.

## Poster layout (20 Dec 2026)

Layout modelled on alltogethernow.ie (captured with Firecrawl): full-bleed square colour bands, centred
compositions, chunky caps headings (Righteous) with Poppins body text, pill buttons, and a navy
footer with an underline-only subscribe field. None of that site's logo, art, photos or text is used.

- Cards and sections are square; only buttons and chips stay as pills.
- Decorative art is abstract cut-paper collage (`components/collage.tsx`: sun, leaves, acacia, kanga
  triangles). It never shows people or scenes, so all photography on the site stays real.
- Removed: spinning stickers, sparkle stars, scrolling word ribbons, the rotating occasion chip,
  kanga borders and numbered "01" section labels.
- Homepage: poster hero → wordmark intro and search → marketplace photo band → "On sale now" line-up
  → occasion tiles on saffron → plan and venues → professionals → tickets photo band → guides list →
  welcome line → join.

## Hero videos, demo section and party mood (24 Dec 2026)

- **Hero:** six short, muted clips (traditional ceremony, wedding, conference, cultural dance, party night, birthday) play in turn under the cut-paper art, which is now sheer (34% opacity, screen blend) and gently moving: the sun bobs and its rays turn, leaf sprays sway, clouds drift. Clips are real footage from Pexels (free commercial licence, no attribution needed); sources are recorded in `config/hero-videos.ts`. People who ask for reduced motion or use data saver see a still poster. No Kenyan ruracio footage was available on Pexels; replace the ceremony clip with real ruracio footage when you have it.
- **Demo section (`/demo`):** sample listings appear only there (and on their own pages, marked Sample and hidden from search). Public lists, the homepage and category pages show real listings only; where none exist yet, the homepage shows a short panel linking to the demo.
- **Countdown:** event cards and the homepage line-up show days, hours and minutes to the start, plus the venue, town and date.
- **Occasions section** is now dark navy with confetti flecks, so the photos stand out.
- **Party touches:** a string of glowing party bulbs across the hero and the events band, confetti flecks on dark bands. All motion stops for reduced-motion users.

## Hero videos, African-centred and slow (28 Dec 2026)

Replaced the audience clips (mostly non-African crowds, some tight crops) with four wide, steady
clips where whole people are in frame: a Maasai dance filmed in Kenya, an aerial outdoor wedding,
a traditional ceremony under event tents and an aerial dance festival. Each is slowed to about
two-thirds speed; clips change every 9 seconds with a 1.8-second fade. Sources are in
`config/hero-videos.ts`.

Update (29 Dec 2026): eight clips, opening with the cultural festival: weddings, a concert stage
(cropped to leave out that event's own logo), a garden birthday party, a banquet-hall venue, a
conference talk, the Maasai dance and the ceremony under tents. Replace with footage from real
Aisle & Arena events when available.

## Hero videos, audience-first (24 Dec 2026)

The hero reel now sells the experience from the audience's side, in premium settings: a packed arena concert, wedding guests dancing under chandeliers, the traditional dance (kept), a full conference hall, a candlelit table set-up at dusk, the traditional ceremony (kept) and a cheering concert crowd. Seven clips, 6 seconds each, 1280×720, muted, real Pexels footage (free commercial licence); sources in `config/hero-videos.ts`. Replaced: the earlier wedding couple, small conference, party night and birthday clips.

## Type (28 Dec 2026)

Headings: **Bricolage Grotesque** (700/800, letter-spacing −0.02em, sentence case). Everything else: **Inter**
(400–700). Both are self-hosted from `app/fonts` (Latin subset), so no third-party font requests. Share images
use the same two faces from `assets/og` (WOFF, as the image renderer needs), and emails use an Inter stack that
falls back to Segoe UI, Helvetica or Arial in mail apps that don't load web fonts. The script wordmark is
unchanged. Replaced Righteous + Poppins (headings were forced to capitals; `.caps` no longer uppercases).

## Branded ticket QR codes (30 Dec 2026; 0028 applied on Supabase the same day)

- Every ticket code is drawn in the event's colour with a centre badge: the event's ticket logo, else the
  organiser's short text (up to 6 characters, set under Ticket design), else the Aisle & Arena monogram.
- Squares are always dark on white (event colour if it reaches 4.5:1 on white, else the accent, else a darker
  shade, else navy), with a white border and standard corner squares. Error correction is H (30%); the badge
  covers about 4% of the code.
- Codes use the compact AA2 format (about 176 characters instead of 235–257), so the grid is 61×61 instead of
  85×85. The gate scanner, online and offline, accepts AA1 and AA2.
- The server decodes every branded code before showing it (badge blank and solid dark); if either fails, the
  plain black-and-white code is shown. Code in `lib/qr-brand.ts` and `lib/server/ticket-qr.ts`; tests in
  `tests/ticket-qr.test.ts` render real SVGs and scan them.
- Centre text needs migration `0028_ticket_qr_text.sql`; until it is applied the field is hidden and codes use
  the logo or monogram.
