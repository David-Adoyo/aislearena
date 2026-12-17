import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { locales } from "@/i18n/config";

/** Signed-in areas: never useful in search (pages are also noindex). */
const privateAreas = ["account", "business/", "organiser/", "scan", "admin", "pay/", "sign-in"];

export default function robots(): MetadataRoute.Robots {
  const isProd = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : true;
  if (!isProd) return { rules: { userAgent: "*", disallow: "/" } }; // never index previews
  const prefixes = ["", ...locales.filter((l) => l !== "en").map((l) => `/${l}`)];
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...prefixes.flatMap((p) => [`${p}/checkout/`, `${p}/discover`, ...privateAreas.map((a) => `${p}/${a}`)]), "/api/"] },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
