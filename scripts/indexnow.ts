/**
 * Tell IndexNow engines (Bing, Yandex, Seznam, Naver…) about every URL in the live sitemap,
 * so new events and pages are picked up within hours instead of waiting for a crawl.
 *   npx tsx scripts/indexnow.ts                 # submit the whole sitemap
 *   npx tsx scripts/indexnow.ts /events/nairobi/x   # submit specific paths
 * The key file lives at public/<key>.txt; keep INDEXNOW_KEY in step with it.
 */
const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://aislearena.co.ke").replace(/\/$/, "");
const KEY = process.env.INDEXNOW_KEY ?? "ab4d001fd97612be2b96a79ba8319b53";

async function sitemapUrls(): Promise<string[]> {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
}

async function main() {
  const args = process.argv.slice(2);
  const urls = args.length ? args.map((p) => (p.startsWith("http") ? p : `${SITE}${p}`)) : await sitemapUrls();
  const host = new URL(SITE).host;
  for (let i = 0; i < urls.length; i += 10000) {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls.slice(i, i + 10000) }),
    });
    console.log(`IndexNow: ${res.status} for ${Math.min(10000, urls.length - i)} URLs`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
