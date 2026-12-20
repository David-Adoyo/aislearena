// Renders the animated ad to MP4 (vertical 9:16 and square 1:1) and a few still frames.
// Usage: node marketing/ads/src/render.js [outDir]   (needs Playwright + ffmpeg)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '../../..');
const out = path.resolve(process.argv[2] || path.join(__dirname, '../out'));
const tmp = fs.mkdtempSync(path.join(process.env.AD_TMP || require('os').tmpdir(), 'adframes-'));
fs.mkdirSync(out, { recursive: true });

const logo = fs.readFileSync(path.join(root, 'components/logo-paths.ts'), 'utf8');
const WM = { d: logo.match(/WORDMARK[\s\S]*?d:\s*"([^"]+)"/)[1], viewBox: logo.match(/WORDMARK[\s\S]*?viewBox:\s*"([^"]+)"/)[1], stroke: +logo.match(/LOGO_STROKE\s*=\s*([\d.]+)/)[1] };
const P = (f) => 'file://' + path.join(root, 'public/photos', f);
const CUTS = [
  { src: P('c-wedding-photographers.jpg'), label: 'Photographers', pos: 'center 30%' },
  { src: P('c-caterers.jpg'), label: 'Caterers', pos: 'center 30%' },
  { src: P('v-coastline-sound.jpg'), label: 'DJs & sound', pos: 'center 30%' },
  { src: P('v-glow-bridal.jpg'), label: 'Make-up artists', pos: 'center 30%' },
  { src: P('v-lakeside-decor.jpg'), label: 'Décor', pos: 'center 25%' },
  { src: P('v-benga-roots.jpg'), label: 'Live bands', pos: 'center 30%' },
  { src: P('c-wedding-venues.jpg'), label: 'Venues', pos: 'center 50%' },
];
const URLTEXT = process.env.AD_URL_TEXT || 'aislearena.vercel.app/become-a-vendor';
const FPS = 30;
// Original soundtrack (music.py), levelled to -14 LUFS when it's added to each video.
const SOUND = process.env.AD_NO_MUSIC ? null : path.join(tmp, 'soundtrack.wav');
if (SOUND) execFileSync('python3', [path.join(__dirname, 'music.py'), SOUND], { stdio: 'ignore' });

(async () => {
  if (process.env.AD_SKIP_VIDEO) return;
  const b = await chromium.launch();
  for (const [name, W, H] of [['story-1080x1920', 1080, 1920], ['square-1080x1080', 1080, 1080]]) {
    const p = await b.newPage({ viewport: { width: W, height: H } });
    await p.addInitScript(({ W, H, CUTS, WM, URLTEXT }) => {
      Object.assign(window, { ADW: W, ADH: H, CUTS, WM, URLTEXT });
    }, { W, H, CUTS, WM, URLTEXT });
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
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, `aisle-arena-pros-${name}.mp4`)]);
    // a still of each scene, for the review sheet
    for (const [label, t] of [['cut', 0.5], ['hook', 7.5], ['reasons', 10.9], ['offer', 12.9], ['end', dur - 0.05]]) {
      await p.evaluate((t) => window.render(t), t);
      await p.screenshot({ path: path.join(tmp, `${name}-${label}.png`) });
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
  const PH = ['c-wedding-photographers.jpg', 'c-caterers.jpg', 'v-coastline-sound.jpg'].map(P);
  for (const [name, W, H] of [['feed-1080x1350', 1080, 1350], ['story-1080x1920', 1080, 1920], ['link-1200x628', 1200, 628]]) {
    const p = await b.newPage({ viewport: { width: W, height: H } });
    await p.addInitScript((a) => Object.assign(window, a), { ADW: W, ADH: H, PH, WM, URLTEXT });
    await p.goto('file://' + path.join(__dirname, 'static.html'));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, `aisle-arena-pros-still-${name}.png`) });
  }
  await b.close();
  console.log('stills done');
})();
