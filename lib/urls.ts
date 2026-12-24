import { getCategory } from "@/config/categories";

/**
 * Public addresses for listings (masterplan §5):
 *   /providers/{category}/{name}  professionals
 *   /venues/{town}/{name}         venues
 *   /events/{town}/{name}         events
 * The old /vendors/{name} and /event/{name} addresses redirect permanently to these.
 */
export const isVenueCategory = (category: string) => getCategory(category)?.group === "venues";

export function vendorPath(v: { slug: string; category: string; city: string }) {
  return isVenueCategory(v.category) ? `/venues/${v.city}/${v.slug}` : `/providers/${v.category}/${v.slug}`;
}

export function eventPath(e: { slug: string; city: string }) {
  return `/events/${e.city}/${e.slug}`;
}
