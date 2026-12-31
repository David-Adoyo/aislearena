# Aisle & Arena video ads

Three ads share one renderer (`src/render.js`, `src/ad.html`, `src/static.html`, `src/music.py`):

| Ad | For | Landing page |
|---|---|---|
| Professionals | Event businesses: list and get booked | `/become-a-vendor` |
| Organisers | Event organisers: sell tickets | `/sell-tickets` |
| Customers | People planning and going to events | `/` |

Render one with `AD=pros|organisers|customers node marketing/ads/src/render.js`. Each ad's copy lives in
the `ADS` table in `render.js`; every claim must match `config/site.ts` and `content/organiser-pitch.ts`.
Type matches the site: Bricolage Grotesque headings, Inter text. Each soundtrack is the same original groove in its own key (the customers ad uses a brighter major
progression), so the three sound related but not identical.

Run the ticket and M-Pesa ads once live payments are switched on (Safaricom Daraja go-live, or Paystack).

---

# Professionals ad: "Your next booking is planning right now"

Recruits event professionals in Kenya to list on Aisle & Arena. Every claim matches `config/site.ts` and the
pricing page: free to list, 12% standard commission, 8% for founding professionals for their first 6 months,
M-Pesa or card deposits. Change those numbers there first, then re-render.

## Files (`out/`)

| File | Use it for |
|---|---|
| `aisle-arena-pros-story-1080x1920.mp4` | Instagram/Facebook Reels and Stories, TikTok, WhatsApp Status, YouTube Shorts |
| `aisle-arena-pros-square-1080x1080.mp4` | Facebook and Instagram feed, LinkedIn, X |
| `aisle-arena-pros-still-feed-1080x1350.png` | Feed image ad (4:5) |
| `aisle-arena-pros-still-story-1080x1920.png` | Story or Status image, printed flyer, WhatsApp broadcast |
| `aisle-arena-pros-still-link-1200x628.png` | Link-preview and Google display ads |

The videos are 15.75 seconds with an original soundtrack: a 120 BPM amapiano / afro-house groove (log-drum bass,
shakers, claps, chord stabs) written in code in `src/music.py`, with no samples or third-party music, so there
is nothing to license. Every photo cut lands every 1.5 beats, and each scene change and the 8% reveal sits on a
hit. The audio is levelled to −14 LUFS, the loudness Meta, TikTok and YouTube normalise to. The words are all on
screen, so the ad still works with the sound off.

Scenes: real Kenyan professionals cut every 0.75 s (photographers, caterers, DJs and sound, make-up artists,
décor, live bands, venues) → "Your next booking is planning right now." → "Free to list. Quote line by line.
Get paid by M-Pesa." → "Founding professionals pay 8% commission for 6 months" → logo and "List your business".

## Where the ad goes

`/become-a-vendor` was rebuilt as the landing page: the case is made on the first screen (who it's for, free to
join, the founding rate) and the application form is always one tap away on phones. Use a tracking link per
platform so applications can be traced to the ad:

- Meta: `https://aislearena.co.ke/become-a-vendor?utm_source=meta&utm_medium=paid_social&utm_campaign=pros_founding`
- TikTok: `https://aislearena.co.ke/become-a-vendor?utm_source=tiktok&utm_medium=paid_social&utm_campaign=pros_founding`
- Google: `https://aislearena.co.ke/become-a-vendor?utm_source=google&utm_medium=display&utm_campaign=pros_founding`
- WhatsApp: `https://aislearena.co.ke/become-a-vendor?utm_source=whatsapp&utm_medium=social&utm_campaign=pros_founding`
- Swahili page: replace `/become-a-vendor` with `/sw/become-a-vendor`

The ads show aislearena.co.ke/become-a-vendor. To change the address shown, re-render with `AD_URL_TEXT=…`.

## Ad wording

**Primary text (English)**
> Photographers, caterers, DJs, décor, venues and every event pro in Kenya: couples, families and companies are
> planning right now. List your business on Aisle & Arena for free, answer enquiries with a proper itemised quote,
> and get paid by M-Pesa. Founding professionals pay just 8% commission for their first 6 months.

**Primary text (Swahili)**
> Wapiga picha, wapishi, ma-DJ, mapambo, kumbi na kila mtaalamu wa sherehe Kenya: watu wanapanga sasa hivi.
> Orodhesha biashara yako kwenye Aisle & Arena bure, jibu maombi kwa nukuu kamili, na ulipwe kwa M-Pesa.
> Waanzilishi wanalipa kamisheni ya 8% tu kwa miezi 6 ya kwanza.

**Headlines** (pick one; 40 characters or fewer)
- Your next booking is planning right now
- List your events business free
- Founding pros: 8% for 6 months
- Kazi yako ijayo inapangwa sasa

**Description:** Free to list. Pay commission only when you're booked.

**Button:** Sign up (Meta) · Apply now (TikTok/Google)

**Targeting idea:** Kenya; ages 21–55; interests in wedding photography, catering, event planning, DJing,
make-up artistry, event venues; also people who manage a Facebook or Instagram business page.

## Re-rendering

```bash
node marketing/ads/src/render.js marketing/ads/out
```

Needs Playwright with Chromium, ffmpeg, and Python 3 with numpy (for the soundtrack). `AD_SKIP_VIDEO=1` renders
only the stills; `AD_SKIP_STILLS=1` only the videos; `AD_NO_MUSIC=1` leaves the videos silent. The photos come
from `public/photos/`. If you change scene timings in `src/ad.html`, move the matching hits in `src/music.py`.

---

# Organisers ad: "Your crowd is ready. Sell out your event."

Files in `out/`: `aisle-arena-organisers-story-1080x1920.mp4`, `aisle-arena-organisers-square-1080x1080.mp4`,
and stills `aisle-arena-organisers-still-{feed-1080x1350,story-1080x1920,link-1200x628}.png`.

Scenes (15.75 s): real Kenyan events cut every 0.75 s (concerts, festivals, conferences, comedy nights, worship
nights, food festivals, live music) → "Your crowd is ready. Sell out your event." → "Paid by M-Pesa or card. QR
tickets at the gate. Paid out 3 days after the show." → "Founding organisers pay just 4% per paid ticket for 6 months, then 6%; free events cost
nothing" → logo, "Sell your tickets", "Free to set up · Pay per ticket sold".

Tracking links:
- Meta: `https://aislearena.co.ke/sell-tickets?utm_source=meta&utm_medium=paid_social&utm_campaign=organisers_launch`
- TikTok: `https://aislearena.co.ke/sell-tickets?utm_source=tiktok&utm_medium=paid_social&utm_campaign=organisers_launch`
- Google: `https://aislearena.co.ke/sell-tickets?utm_source=google&utm_medium=display&utm_campaign=organisers_launch`
- WhatsApp: `https://aislearena.co.ke/sell-tickets?utm_source=whatsapp&utm_medium=social&utm_campaign=organisers_launch`
- Swahili page: `/sw/sell-tickets`

**Primary text (English)**
> Running a concert, festival, conference, comedy night or church event in Kenya? Sell your tickets on Aisle &
> Arena: fans pay by M-Pesa or card, get a QR ticket on their phone, and your team scans them in at the gate.
> Setting up is free and free events cost nothing. For paid tickets it's 6% per ticket, and organisers who join
> during our launch pay just 4% for their first 6 months. Your money is paid out 3 days after the show.

**Primary text (Swahili)**
> Unaandaa tamasha, kongamano, usiku wa vichekesho au tukio la kanisa Kenya? Uza tiketi zako kwenye Aisle &
> Arena: mashabiki hulipa kwa M-Pesa au kadi, hupata tiketi ya QR kwenye simu, na timu yako huwaskani langoni.
> Kuanza ni bure na matukio ya bure hayalipishwi. Kwa tiketi za kulipia ni 6% kwa kila tiketi, na waandaaji
> wanaojiunga wakati wa uzinduzi hulipa 4% tu kwa miezi 6 ya kwanza. Pesa zako hulipwa siku 3 baada ya tukio.

**Headlines** (40 characters or fewer)
- Your crowd is ready. Sell out your event.
- Sell tickets by M-Pesa, free to set up
- Founders pay just 4% per ticket
- Uza tiketi zako kwa M-Pesa

**Description:** Free to set up. Pay only per ticket sold.

**Suggested targeting:** Kenya, 21–55; interests in event planning, concerts, music festivals, church events,
conferences, nightlife; Facebook and Instagram page admins; lookalikes of organisers who sign up.

---

# Customers ad: "Every celebration starts right here."

Files in `out/`: `aisle-arena-customers-story-1080x1920.mp4`, `aisle-arena-customers-square-1080x1080.mp4`,
and stills `aisle-arena-customers-still-{feed-1080x1350,story-1080x1920,link-1200x628}.png`
(the stills use the shorter line "Plan it. Book it. Be there.").

Scenes (15.75 s): real Kenyan celebrations cut every 0.75 s (weddings, concerts, ruracio, graduations, parties,
private dinners, birthdays) → "Every celebration starts right here." → "Tickets by M-Pesa. Compare real quotes.
Plan it all in one place." → "Planning tools are free: checklist, budget, guest list, schedule" → logo, "Find your
next event", "Plan · Book · Get tickets".

Tracking links:
- Meta: `https://aislearena.co.ke/?utm_source=meta&utm_medium=paid_social&utm_campaign=customers_launch`
- TikTok: `https://aislearena.co.ke/?utm_source=tiktok&utm_medium=paid_social&utm_campaign=customers_launch`
- Google: `https://aislearena.co.ke/?utm_source=google&utm_medium=display&utm_campaign=customers_launch`
- WhatsApp: `https://aislearena.co.ke/?utm_source=whatsapp&utm_medium=social&utm_campaign=customers_launch`
- Swahili: `https://aislearena.co.ke/sw?utm_source=meta&utm_medium=paid_social&utm_campaign=customers_launch`
- For a single big event, point the ad at that event's page instead.

**Primary text (English)**
> Weddings, ruracio, birthdays, graduations, concerts: every celebration starts on Aisle & Arena. Get event
> tickets by M-Pesa, compare real quotes from photographers, caterers, venues and more, and plan everything in one
> place with a free checklist, budget, guest list and schedule.

**Primary text (Swahili)**
> Harusi, ruracio, siku za kuzaliwa, mahafali, matamasha: kila sherehe inaanzia Aisle & Arena. Nunua tiketi kwa
> M-Pesa, linganisha nukuu halisi kutoka kwa wapiga picha, wapishi, kumbi na wengine, na upange kila kitu mahali
> pamoja kwa orodha, bajeti, wageni na ratiba, bure.

**Headlines** (40 characters or fewer)
- Every celebration starts right here
- Plan it. Book it. Be there.
- Event tickets by M-Pesa
- Kila sherehe inaanzia hapa

**Description:** Plan, book and get tickets in one place.

**Suggested targeting:** Kenya, 20–45, Nairobi, Mombasa, Kisumu, Nakuru and Eldoret first; interests in weddings,
concerts, nightlife, live music; recently engaged; parents (birthdays, graduations).
