import type { Metadata } from "next";
import { Breadcrumbs, Container, PageHero } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

const palettes = [
  { name: "Savanna gold", mood: "Warm, sunlit and grounded — ideal for garden weddings and late-afternoon ceremonies.", colours: ["#B08D57", "#E3D7C3", "#5E6B45", "#F1E8DA", "#1F1C19"] },
  { name: "Terracotta courtyard", mood: "Earthy clay tones with cream linens; beautiful with candlelight and dried florals.", colours: ["#9C4F33", "#D9A47C", "#F1E8DA", "#6B635B", "#FAF7F2"] },
  { name: "Midnight gala", mood: "Deep charcoal, brass and ivory for black-tie dinners and evening launches.", colours: ["#1F1C19", "#3A342E", "#B08D57", "#E3D7C3", "#FAF7F2"] },
  { name: "Coastal linen", mood: "Sea-glass blues and sand for beach ceremonies and ocean-view receptions.", colours: ["#5D7B83", "#A9C2C3", "#E3D7C3", "#F7F3EC", "#2C3E44"] },
  { name: "Kente celebration", mood: "Confident golds, greens and reds inspired by woven textiles for traditional ceremonies.", colours: ["#C8962E", "#2F6B4A", "#A8322D", "#1F1C19", "#F1E8DA"] },
  { name: "Jacaranda spring", mood: "Soft violet and fresh green — joyful for birthdays, showers and daytime parties.", colours: ["#8A72B8", "#C9B8E3", "#6E8B4E", "#F4EFE6", "#3D3550"] },
  { name: "Desert dusk", mood: "Rose, sand and copper for desert camps, rooftops and sunset dinners.", colours: ["#C98B78", "#E8C9A8", "#A0603F", "#F6EDE3", "#4A3A33"] },
  { name: "Botanical boardroom", mood: "Calm greens with warm neutrals — polished for conferences and corporate dinners.", colours: ["#3F5A45", "#8FA58A", "#E3D7C3", "#FAF7F2", "#1F1C19"] },
];

export async function generateMetadata({ params }: PageProps<"/[lang]/inspiration">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  return pageMetadata({ title: "Event colour palettes & themes", description: "Colour palettes and themes for weddings, birthdays, galas and corporate events, with hex codes to share with your stylist.", path: "/inspiration", locale, translated: false });
}

export default async function InspirationPage({ params }: PageProps<"/[lang]/inspiration">) {
  const { t, L } = await resolveLocale(params);
  return (
    <div lang="en">
      <PageHero title="Palettes & themes" lead="Starting points to share with your stylist, florist and stationer. Every palette includes hex codes." crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.footer.inspiration }]} />} />
      <Container className="grid gap-8 py-14 sm:grid-cols-2">
        {palettes.map((p) => (
          <section key={p.name} className="overflow-hidden rounded-[var(--radius-xl)] border border-sand bg-white">
            <div className="flex h-40">{p.colours.map((c) => <div key={c} className="flex-1" style={{ background: c }} />)}</div>
            <div className="p-6">
              <h2 className="display text-2xl">{p.name}</h2>
              <p className="mt-2 text-ink-2">{p.mood}</p>
              <ul className="mt-4 flex flex-wrap gap-2">{p.colours.map((c) => <li key={c} className="tabular rounded-full bg-champagne px-3 py-1 font-mono text-xs">{c}</li>)}</ul>
            </div>
          </section>
        ))}
      </Container>
    </div>
  );
}
