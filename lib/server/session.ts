import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { loadViewer, SESSION_COOKIE, verifySession, type Viewer } from "./auth";
import { dbConfigured } from "./db";

export const currentUserId = cache(async (): Promise<string | null> => {
  if (!dbConfigured) return null;
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value);
});

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const uid = await currentUserId();
  return uid ? loadViewer(uid) : null;
});

/** Pages behind sign-in. */
export async function requireViewer(next: string): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return v;
}

export async function requireStaff(next: string, roles?: string[]) {
  const v = await requireViewer(next);
  if (!v.staffRole || (roles && !roles.includes(v.staffRole) && v.staffRole !== "super_admin")) redirect("/account?error=" + encodeURIComponent("That area is for platform staff."));
  return v;
}

export async function clientIp() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  return ip && /^[\d.:a-f]+$/i.test(ip) ? ip : null;
}
