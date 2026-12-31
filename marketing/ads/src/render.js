// Renders the animated ad to MP4 (vertical 9:16 and square 1:1) and a few still frames.
// Usage: AD=pros|organisers|customers node marketing/ads/src/render.js [outDir]   (needs Playwright + ffmpeg)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '../../..');
const out = path.resolve(process.argv[2] || path.join(__dirname, '../out'));
const tmp = fs.mkdtempSync(path.join(process.env.AD_TMP || require('os').tmpdir(), 'adframes-'));
fs.mkdirSync(out, { recursive: true });

const logo = fs.readFileSync(path.join(root, 'components/logo-paths.ts'), 'utf8');
const WM = { d: logo.match(/WORDMARK[\s\S]*?d:\s*"([^"]+)"/)[1], viewBox: logo.match(/WORDMARK[\s\S]*?viewBox:\s*"([^"]+)"/)[1], stroke: +logo.match(/LOGO_STROKE\s*=\s*([\d.]+)/)[1] };
const P = (f) => 'file://' + path.join(root, 'public/photos', f);
// Every claim must match config/site.ts and content/organiser-pitch.ts (6% per paid ticket, 4% for founding organisers
// for 6 months, free events free, payouts 3 days after the event, M-Pesa or card). Change those first, then re-render.
const ADS = {
  pros: {
    cuts: [['cat-wedding-photographers-ke.jpg', 'Photographers'], ['cat-caterers-ke.jpg', 'Caterers'], ['v-coastline-sound.jpg', 'DJs & sound'],
      ['v-glow-bridal.jpg', 'Make-up artists'], ['v-lakeside-decor.jpg', 'Décor', 'center 25%'], ['v-benga-roots.jpg', 'Live bands'], ['cat-wedding-venues.jpg', 'Venues', 'center 50%']],
    url: 'aislearena.co.ke/become-a-vendor', copy: null, still: null,
    stillPhotos: ['cat-wedding-photographers-ke.jpg', 'cat-caterers-ke.jpg', 'v-coastline-sound.jpg'],
  },
  organisers: {
    cuts: [['e-sunset-sessions.jpg', 'Concerts'], ['e-diani-festival.jpg', 'Festivals'], ['e-founders-summit.jpg', 'Conferences', 'center 20%'],
      ['e-stand-up.jpg', 'Comedy nights', 'center 20%'], ['e-worship-night.jpg', 'Worship nights'], ['e-swahili-food.jpg', 'Food festivals'], ['e-benga-night.jpg', 'Live music', 'center 25%']],
    url: 'aislearena.co.ke/sell-tickets',
    copy: {
      top: 'EVENT ORGANISERS IN <b>KENYA</b>',
      hook: ['Your crowd', 'is ready.', 'Sell out', 'your event.'],
      reasons: ['Paid by<br><span style="white-space:nowrap">M-Pesa</span> or card.', 'QR tickets<br>at the gate.', 'Paid out 3 days<br>after the show.'],
      offer: ['Founding organisers pay just', '4%', 'per ticket for 6 months<br>then 6% · free events free'],
      end: ['Sell your tickets', 'Free to set up · Pay per ticket sold'],
    },
    still: { badge: ['FOUNDERS<br>PAY JUST', '4%', 'per ticket for<br>6 months'], head: ['Sell out your', 'next event.'],
      bullets: ['M-Pesa & card', 'QR tickets', 'Paid in 3 days'], cta: 'Sell tickets' },
    stillPhotos: ['e-sunset-sessions.jpg', 'e-founders-summit.jpg', 'e-benga-night.jpg'],
  },
  customers: {
    cuts: [['occ-wedding.jpg', 'Weddings'], ['festival.jpg', 'Concerts'], ['occ-ruracio.jpg', 'Ruracio'], ['occ-graduation.jpg', 'Graduations'],
      ['dj.jpg', 'Parties'], ['occ-private-dinner.jpg', 'Private dinners'], ['occ-birthday.jpg', 'Birthdays', 'center 40%']],
    url: 'aislearena.co.ke',
    copy: {
      top: "WHAT'S ON IN <b>KENYA</b>",
      hook: ['Every', 'celebration', 'starts', 'right here.'],
      reasons: ['Tickets by<br><span style="white-space:nowrap">M-Pesa</span>.', 'Compare real<br>quotes.', 'Plan it all<br>in one place.'],
      offer: ['Planning tools are', 'Free', 'checklist · budget<br>guest list · schedule'],
      end: ['Find your next event', 'Plan · Book · Get tickets'],
    },
    still: { badge: ['PLANNING<br>TOOLS ARE', 'FREE', 'for every<br>celebration'], head: ['Plan it. <span style="white-space:nowrap">Book it.</span>', 'Be there.'],
      bullets: ['Tickets by M-Pesa', 'Compare real quotes', 'Plan in one place'], cta: 'Find your event' },
    stillPhotos: ['occ-wedding.jpg', 'occ-ruracio.jpg', 'festival.jpg'],
  },
};
const AD = process.env.AD || 'pros';
const cfg = ADS[AD]; if (!cfg) throw new Error('unknown AD ' + AD);
const CUTS = cfg.cuts.map(([f, label, pos]) => ({ src: P(f), label, pos: pos || 'center 30%' }));
const URLTEXT = process.env.AD_URL_TEXT || cfg.url;
const COPY = cfg.copy, STILL = cfg.still;
const FPS = 30;
// Original soundtrack (music.py), levelled to -14 LUFS when it's added to each video.
const SOUND = process.env.AD_NO_MUSIC ? null : path.join(tmp, 'soundtrack.wav');
if (SOUND) execFileSync('python3', [path.join(__dirname, 'music.py'), SOUND, AD], { stdio: 'ignore' });

(async () => {
  if (process.env.AD_SKIP_VIDEO) return;
  const b = await chromium.launch();
  for (const [name, W, H] of [['story-1080x1920', 1080, 1920], ['square-1080x1080', 1080, 1080]]) {
    const p = await b.newPage({ viewport: { width: W, height: H } });
    await p.addInitScript(({ W, H, CUTS, WM, URLTEXT, COPY }) => {
      Object.assign(window, { ADW: W, ADH: H, CUTS, WM, URLTEXT, COPY });
    }, { W, H, CUTS, WM, URLTEXT, COPY });
    await p.goto('file://' + path.join(__dirname, 'ad.html'));
    await p.evaluate(() => document.fonts.ready);
    // preload every photo so no frame catches one half-decoded
    await p.evaluate(async (srcs) => Promise.all(srcs.map((s) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = s; }))), CUTS.map((c) => c.src));
    const dur = await p.evaluate(() => window.DURATION);
    const n = Math.round(dur * FPS);
    const dir = path.join(tmp, name); fs.mkdirSync(dir);
    for (let f = 0; f < n; f++) {
      await p.evaluate((t) => window.render(t), f / FPS);
      await p.screenshot({ path: path.join(dir, `f${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
    }
    const audio = SOUND ? ['-i', SOUND, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest'] : [];
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.jpg'), ...audio,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, `aisle-arena-${AD}-${name}.mp4`)]);
    // a still of each scene, for the review sheet
    for (const [label, t] of [['cut', 0.5], ['hook', 7.5], ['reasons', 10.9], ['offer', 12.9], ['end', dur - 0.05]]) {
      await p.evaluate((t) => window.render(t), t);
      await p.screenshot({ path: path.join(tmp, `${AD}-${name}-${label}.png`) });
    }
    console.log(name, n, 'frames', dur.toFixed(1) + 's');
    await p.close();
  }
  await b.close();
  console.log('stills in', tmp);
})();

// Still image ads: feed 4:5, story 9:16 and link preview 1.91:1.
(async () => {
  if (process.env.AD_SKIP_STILLS) return;
  const b = await chromium.launch();
  const PH = cfg.stillPhotos.map(P);
  for (const [name, W, H] of [['feed-1080x1350', 1080, 1350], ['story-1080x1920', 1080, 1920], ['link-1200x628', 1200, 628]]) {
    const p = await b.newPage({ viewport: { width: W, height: H } });
    await p.addInitScript((a) => Object.assign(window, a), { ADW: W, ADH: H, PH, WM, URLTEXT, STILL });
    await p.goto('file://' + path.join(__dirname, 'static.html'));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, `aisle-arena-${AD}-still-${name}.png`) });
  }
  await b.close();
  console.log('stills done');
})();
