import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { site } from "@/config/site";
import { getDictionary } from "@/i18n";
import { isLocale, localeMeta, locales, type Locale } from "@/i18n/config";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { JsonLd } from "@/components/json-ld";
import { organizationLd, websiteLd } from "@/lib/seo";
import "../globals.css";

const display = localFont({
  variable: "--font-heading",
  display: "swap",
  src: [
    { path: "../fonts/bricolage-grotesque-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../fonts/bricolage-grotesque-latin-800-normal.woff2", weight: "800", style: "normal" },
  ],
});
const inter = localFont({
  variable: "--font-body",
  display: "swap",
  src: [
    { path: "../fonts/inter-latin-400-normal.woff2", weight: "400" },
    { path: "../fonts/inter-latin-500-normal.woff2", weight: "500" },
    { path: "../fonts/inter-latin-600-normal.woff2", weight: "600" },
    { path: "../fonts/inter-latin-700-normal.woff2", weight: "700" },
  ],
});

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: site.themeColor,
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const locale = (isLocale(lang) ? lang : "en") as Locale;
  const t = getDictionary(locale);
  return {
    metadataBase: new URL(site.url),
    title: { default: t.meta.homeTitle, template: `%s · ${site.name}` },
    description: t.meta.homeDescription,
    applicationName: site.name,
    authors: [{ name: site.name }],
    formatDetection: { telephone: false },
    appleWebApp: { title: site.name, statusBarStyle: "black-translucent" },
    other: { "msapplication-TileColor": site.themeColor },
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION,
      other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
    },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <html lang={localeMeta[lang].hreflang} dir={localeMeta[lang].dir} className={`${display.variable} ${inter.variable}`}>
      <body className="min-h-dvh bg-page">
        <JsonLd data={[organizationLd(), websiteLd(lang)]} />
        <SiteHeader locale={lang} t={t} />
        <main id="main">{children}</main>
        <SiteFooter locale={lang} t={t} />
      </body>
    </html>
  );
}
