import { createHash } from "node:crypto";

/** Deterministic UUIDs for sample rows, shared by the seed script and the app. */
export function demoId(key: string) {
  const h = createHash("md5").update(`aa-demo:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
export const demoTicketTypeId = (eventSlug: string, typeId: string) => demoId(`tt:${eventSlug}:${typeId}`);
export const demoOrgId = (slug: string) => demoId(`org:${slug}`);
export const demoListingId = (slug: string) => demoId(`listing:${slug}`);
