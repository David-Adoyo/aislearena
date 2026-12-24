import type { NavItem } from "./ui";
import type { Viewer } from "@/lib/server/auth";

export function accountNav(active: string, v: Viewer, T: (s: string) => string = (s) => s): NavItem[] {
  const items: NavItem[] = [
    { href: "/account", label: T("Overview") },
    { href: "/account/events/new", label: T("Plan an event") },
    { href: "/account/bookings", label: T("Bookings") },
    { href: "/account/tickets", label: T("Tickets") },
    { href: "/account/saved", label: T("Saved") },
    { href: "/account/notifications", label: T("Notifications") },
    { href: "/account/security", label: T("Security") },
  ];
  for (const o of v.orgs) {
    if (o.capabilities.includes("vendor")) items.push({ href: `/business/${o.slug}`, label: `${o.name} · ${T("business")}` });
    if (o.capabilities.includes("organiser")) items.push({ href: `/organiser/${o.slug}`, label: `${o.name} · ${T("events")}` });
  }
  if (!v.orgs.length) items.push({ href: "/business", label: T("List your business") });
  if (v.staffRole) items.push({ href: "/admin", label: T("Platform admin") });
  return items.map((i) => ({ ...i, active: i.href === active }));
}

export function businessNav(slug: string, active: string, counts: { enquiries?: number } = {}): NavItem[] {
  const b = `/business/${slug}`;
  return [
    { href: b, label: "Overview" },
    { href: `${b}/setup`, label: "Setup guide" },
    { href: `${b}/enquiries`, label: "Enquiries", count: counts.enquiries },
    { href: `${b}/bookings`, label: "Bookings" },
    { href: `${b}/calendar`, label: "Calendar" },
    { href: `${b}/listings`, label: "Listings" },
    { href: `${b}/tickets`, label: "Ticket sales" },
    { href: `${b}/earnings`, label: "Earnings & payouts" },
    { href: `${b}/reviews`, label: "Reviews" },
    { href: `${b}/promote`, label: "Promote" },
    { href: `${b}/plan`, label: "Plan & billing" },
    { href: `${b}/settings`, label: "Verification & settings" },
    { href: "/account", label: "← My account" },
  ].map((i) => ({ ...i, active: i.href === active }));
}

export function organiserNav(slug: string, active: string): NavItem[] {
  const b = `/organiser/${slug}`;
  return [
    { href: b, label: "Events" },
    { href: `${b}/events/new`, label: "Create event" },
    { href: `${b}/earnings`, label: "Earnings & payouts" },
    { href: `${b}/promote`, label: "Promote" },
    { href: `${b}/plan`, label: "Plan & billing" },
    { href: `${b}/settings`, label: "Verification & settings" },
    { href: "/scan", label: "Open scanner" },
    { href: "/account", label: "← My account" },
  ].map((i) => ({ ...i, active: i.href === active }));
}

export function adminNav(active: string, role: string | null): NavItem[] {
  const all: (NavItem & { roles?: string[] })[] = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/analytics", label: "Analytics", roles: ["operations", "finance"] },
    { href: "/admin/accounts", label: "All accounts", roles: ["operations", "support"] },
    { href: "/admin/organisations", label: "Organisers & businesses", roles: ["operations", "support"] },
    { href: "/admin/bookings", label: "All bookings", roles: ["operations", "support"] },
    { href: "/admin/orders", label: "All ticket orders", roles: ["operations", "support"] },
    { href: "/admin/verification", label: "Verification", roles: ["trust_safety", "operations"] },
    { href: "/admin/events", label: "Event review", roles: ["trust_safety", "operations"] },
    { href: "/admin/disputes", label: "Disputes", roles: ["trust_safety", "operations", "support"] },
    { href: "/admin/reports", label: "Reports", roles: ["trust_safety", "support"] },
    { href: "/admin/promotions", label: "Sponsored placements", roles: ["trust_safety", "operations"] },
    { href: "/admin/payouts", label: "Payouts", roles: ["finance"] },
    { href: "/admin/refunds", label: "Refunds", roles: ["finance", "support"] },
    { href: "/admin/reconciliation", label: "Reconciliation", roles: ["finance"] },
    { href: "/admin/ledger", label: "Ledger & revenue", roles: ["finance"] },
    { href: "/admin/fees", label: "Fee rules", roles: ["finance"] },
    { href: "/admin/notifications", label: "Notifications", roles: ["operations", "support"] },
    { href: "/admin/audit", label: "Audit log" },
  ];
  return all.filter((i) => !i.roles || role === "super_admin" || (role && i.roles.includes(role))).map(({ roles: _r, ...i }) => ({ ...i, active: i.href === active }));
}
