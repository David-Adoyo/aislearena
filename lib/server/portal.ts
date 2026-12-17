import "server-only";
import { notFound } from "next/navigation";
import { orgForMember } from "./organisations";
import { requireViewer } from "./session";

/** Portal guard: the viewer must belong to the organisation and it must have the capability. */
export async function loadOrg(slug: string, capability: "vendor" | "organiser", path: string) {
  const v = await requireViewer(path);
  const org = await orgForMember(v.id, slug);
  if (!org || !org.capabilities.includes(capability)) notFound();
  return { v, org };
}
