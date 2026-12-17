import { locales } from "@/i18n/config";

/**
 * Route words that dynamic SEO slugs (/[category]) must never use.
 * A unit test asserts no category slug collides with this list.
 */
export const reservedSlugs = new Set<string>([
  ...locales,
  "account", "admin", "pay", "sign-in", "sign-out", "api", "business", "checkout", "discover", "event", "events",
  "guides", "help", "how-it-works", "inspiration", "legal", "locations", "organise",
  "organiser", "organisers", "plan", "pricing", "scan", "search", "trust", "vendors",
  "venues", "become-a-vendor", "sitemap", "sitemap.xml", "robots.txt", "manifest.webmanifest",
  "icon", "apple-icon", "opengraph-image", "llms.txt", "about", "contact", "_next",
]);
