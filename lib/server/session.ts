import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { loadViewer, SESSION_COOKIE, verifySession, type Viewer } from "./auth";
import { dbConfigured } from "./db";
import { MFA_COOKIE, mfaCookieValid, mfaStatus } from "./mfa";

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
  // Staff areas need two-step verification: set it up, then verify once per 12 hours.
  if (process.env.STAFF_MFA !== "off" || process.env.APP_ENVIRONMENT === "production") {
    const mfa = await mfaStatus(v.id);
    if (!mfa.enrolled) redirect(`/account/security?setup=1&next=${encodeURIComponent(next)}`);
    if (!mfaCookieValid(v.id, (await cookies()).get(MFA_COOKIE)?.value)) redirect(`/sign-in/mfa?next=${encodeURIComponent(next)}`);
  }
  return v;
}

export async function clientIp() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  return ip && /^[\d.:a-f]+$/i.test(ip) ? ip : null;
}
