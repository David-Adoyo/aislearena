import type { Metadata } from "next";
import { site } from "@/config/site";
import { defaultLocale, localeMeta, localePath, locales, type Locale } from "@/i18n/config";

export const absoluteUrl = (path: string) => `${site.url}${path === "/" ? "" : path}` || site.url;

/**
 * hreflang alternates for a path. Pass `translated: false` for English-only content
 * (guides, legal) so we never advertise a translation that doesn't exist.
 */
export function alternates(path: string, locale: Locale, translated = true): Metadata["alternates"] {
  const canonicalLocale = translated ? locale : defaultLocale;
  const canonical = absoluteUrl(localePath(canonicalLocale, path));
  if (!translated) return { canonical };
  const languages: Record<string, string> = {};
  for (const l of locales) languages[localeMeta[l].hreflang] = absoluteUrl(localePath(l, path));
  languages["x-default"] = absoluteUrl(localePath(defaultLocale, path));
  return { canonical, languages };
}

type PageMetaInput = {
  title: string;
  description: string;
  path: string;
  locale: Locale;
  translated?: boolean;
  noindex?: boolean;
  type?: "website" | "article";
  /** Path of an OG image route; defaults to the segment's opengraph-image. */
  image?: string;
};

export function pageMetadata({ title, description, path, locale, translated = true, noindex, type = "website", image }: PageMetaInput): Metadata {
  const alt = alternates(path, locale, translated);
  // Child segments that set openGraph lose the parent's file-based image, so default to the site card.
  image ??= `/${locale}/opengraph-image`;
  const url = alt?.canonical as string;
  return {
    title,
    description,
    alternates: alt,
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    openGraph: {
      title,
      description,
      url,
      siteName: site.name,
      type,
      locale: localeMeta[locale].ogLocale,
      alternateLocale: translated ? locales.filter((l) => l !== locale).map((l) => localeMeta[l].ogLocale) : undefined,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, site: `@${site.handle}`, images: [image] },
  };
}

/* ------------------------------------------------------------------ JSON-LD */

export type JsonLd = Record<string, unknown>;

function confirmedSocial(): string[] {
  return (process.env.NEXT_PUBLIC_SOCIAL_LINKS ?? "").split(",").map((u) => u.trim()).filter((u) => /^https:\/\//.test(u));
}

export function organizationLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${site.url}/#organization`,
    name: site.name,
    legalName: site.legalName,
    url: site.url,
    logo: { "@type": "ImageObject", url: `${site.url}/logo.png`, width: 512, height: 512 },
    slogan: site.tagline,
    email: site.email,
    areaServed: { "@type": "Country", name: "Kenya" },
    contactPoint: [
      { "@type": "ContactPoint", contactType: "customer support", email: site.supportEmail, areaServed: "KE", availableLanguage: ["English", "Swahili"] },
      { "@type": "ContactPoint", contactType: "sales", email: site.email, areaServed: "KE", availableLanguage: ["English", "Swahili"] },
    ],
    // Only accounts the business has confirmed it owns (comma-separated URLs); never guessed handles.
    ...(confirmedSocial().length ? { sameAs: confirmedSocial() } : {}),
  };
}

export function websiteLd(locale: Locale): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.url}/#website`,
    name: site.name,
    url: absoluteUrl(localePath(locale, "/")),
    inLanguage: localeMeta[locale].hreflang,
    publisher: { "@id": `${site.url}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl(localePath(locale, "/discover"))}?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

/** Only for FAQs that are visibly rendered on the page (masterplan E5). */
export function faqLd(faqs: { q: string; a: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function itemListLd(name: string, items: { name: string; path: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: absoluteUrl(it.path) })),
  };
}

export function articleLd(a: { title: string; description: string; path: string; published: string; updated: string; author: string }): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    mainEntityOfPage: absoluteUrl(a.path),
    datePublished: a.published,
    dateModified: a.updated,
    author: { "@type": "Organization", name: a.author },
    publisher: { "@id": `${site.url}/#organization` },
    image: absoluteUrl(`${a.path}/opengraph-image`),
    inLanguage: "en",
  };
}
