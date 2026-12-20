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

- Meta: `https://aislearena.vercel.app/become-a-vendor?utm_source=meta&utm_medium=paid_social&utm_campaign=pros_founding`
- TikTok: `https://aislearena.vercel.app/become-a-vendor?utm_source=tiktok&utm_medium=paid_social&utm_campaign=pros_founding`
- Google: `https://aislearena.vercel.app/become-a-vendor?utm_source=google&utm_medium=display&utm_campaign=pros_founding`
- WhatsApp: `https://aislearena.vercel.app/become-a-vendor?utm_source=whatsapp&utm_medium=social&utm_campaign=pros_founding`
- Swahili page: replace `/become-a-vendor` with `/sw/become-a-vendor`

Swap in the real domain once it's live, and re-render with `AD_URL_TEXT=yourdomain.co.ke/join`.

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
