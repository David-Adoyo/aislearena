import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { locales } from "@/i18n/config";

export default function robots(): MetadataRoute.Robots {
  const isProd = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : true;
  if (!isProd) return { rules: { userAgent: "*", disallow: "/" } }; // never index previews
  const prefixes = ["", ...locales.filter((l) => l !== "en").map((l) => `/${l}`)];
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...prefixes.flatMap((p) => [`${p}/checkout/`, `${p}/discover`]), "/api/"] },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
