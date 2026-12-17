/**
 * Demo-content gate (masterplan A2.5): sample vendors and events exist only in local
 * and preview environments, are always labelled "Sample", are never indexed, never
 * appear in sitemaps and never count towards thin-page thresholds.
 *
 * NEXT_PUBLIC_DEMO_CONTENT=on|off overrides; otherwise demo content is on everywhere
 * except a Vercel production deployment.
 */
const flag = process.env.NEXT_PUBLIC_DEMO_CONTENT;
export const DEMO_ENABLED = flag ? flag === "on" : process.env.VERCEL_ENV !== "production";
