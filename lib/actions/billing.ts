"use server";

import { redirect } from "next/navigation";
import * as Bill from "@/lib/server/billing";
import * as O from "@/lib/server/organisations";
import { back, str } from "@/lib/server/flash";
import { newIdempotencyKey, startPayment } from "@/lib/server/payments";
import { requireViewer, requireStaff } from "@/lib/server/session";

const uuid = (s: string) => (/^[0-9a-f-]{36}$/.test(s) ? s : "00000000-0000-0000-0000-000000000000");

async function guard(form: FormData) {
  const portal = str(form, "portal") === "organiser" ? "organiser" : "business";
  const slug = str(form, "org");
  const v = await requireViewer(`/${portal}/${slug}`);
  const org = await O.orgForMember(v.id, slug);
  if (!org || !org.capabilities.includes(portal === "business" ? "vendor" : "organiser")) redirect("/account?error=" + encodeURIComponent("You don't have access to that organisation."));
  return { v, org, base: `/${portal}/${org.slug}` };
}

async function pay(v: { id: string; email: string }, target: { subscriptionInvoiceId: string } | { promotionOrderId: string }, form: FormData, path: string) {
  const method = str(form, "method") === "card" ? "card" : "mpesa";
  const r = await startPayment({ uid: v.id, target, method, phone: str(form, "phone"), email: v.email, idempotencyKey: str(form, "key") || newIdempotencyKey(), returnPath: path });
  if (!r.ok) back(path, "error", r.message);
  if (r.next === "redirect" && r.redirectUrl) redirect(r.redirectUrl);
  redirect(`/pay/${r.intentId}?return=${encodeURIComponent(path)}`);
}

export async function buyPlanAction(form: FormData) {
  const { v, org, base } = await guard(form);
  const path = `${base}/plan`;
  const inv = await Bill.createPlanInvoice(v.id, org.id, str(form, "plan"));
  if (!inv.ok) back(path, "error", inv.message);
  await pay(v, { subscriptionInvoiceId: inv.data }, form, path);
}

export async function cancelPlanAction(form: FormData) {
  const { v, org, base } = await guard(form);
  const r = await Bill.cancelPlan(v.id, org.id);
  back(`${base}/plan`, r.ok ? "ok" : "error", r.ok ? "Your plan won't be renewed. Pro features stay on until the end of the paid month." : r.message);
}

export async function bookPromotionAction(form: FormData) {
  const { v, org, base } = await guard(form);
  const path = `${base}/promote`;
  const [kind, id] = str(form, "target").split(":");
  const placement = str(form, "placement") as Bill.Placement;
  if (!(placement in Bill.placementInfo)) back(path, "error", "Choose a placement.");
  const r = await Bill.bookPromotion(v.id, org.id, { listingId: kind === "listing" ? uuid(id ?? "") : undefined, eventId: kind === "event" ? uuid(id ?? "") : undefined, placement, startsOn: str(form, "starts"), weeks: Number(str(form, "weeks")) });
  if (!r.ok) back(path, "error", r.message);
  await pay(v, { promotionOrderId: r.data }, form, path);
}

export async function payPromotionAction(form: FormData) {
  const { v, base } = await guard(form);
  await pay(v, { promotionOrderId: uuid(str(form, "order")) }, form, `${base}/promote`);
}

export async function cancelPromotionAction(form: FormData) {
  const { v, org, base } = await guard(form);
  const r = await Bill.cancelUnpaidPromotion(v.id, org.id, uuid(str(form, "promotion")));
  back(`${base}/promote`, r.ok ? "ok" : "error", r.ok ? "Placement removed." : r.message);
}

export async function adminPullPromotionAction(form: FormData) {
  const v = await requireStaff("/admin/promotions", ["trust_safety", "operations"]);
  const reason = str(form, "reason");
  if (reason.length < 5) back("/admin/promotions", "error", "Give a reason (at least 5 characters).");
  await Bill.adminCancelPromotion(v.id, uuid(str(form, "promotion")), reason);
  back("/admin/promotions", "ok", "Placement pulled.");
}
