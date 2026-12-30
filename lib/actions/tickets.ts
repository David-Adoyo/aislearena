"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { demoTicketTypeId } from "@/lib/demo-ids";
import { asService, one } from "@/lib/server/db";
import { back, str } from "@/lib/server/flash";
import { appUrl, confirmIntent, mpesaViaPaystack, newIdempotencyKey, sandboxAllowed, simulateSandbox, startPayment } from "@/lib/server/payments";
import { currentUserId, getViewer } from "@/lib/server/session";
import { createOrder, fulfilFreeOrder, getEventBySlug } from "@/lib/server/ticketing";
import { sendWelcome, subscribe } from "@/lib/server/marketing";
import { normaliseKenyanPhone } from "@/modules/payments/providers/mpesa";

const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s);
const safeReturn = (raw: string) => {
  const p = raw.startsWith(appUrl()) ? raw.slice(appUrl().length) || "/" : raw;
  return p.startsWith("/") && !p.startsWith("//") ? p : "/account";
};

/** Checkout step 1: hold inventory atomically and create the order. */
export async function createOrderAction(form: FormData) {
  const slug = str(form, "event");
  const sel = str(form, "sel");
  const path = `/checkout/${slug}?sel=${encodeURIComponent(sel)}`;
  const name = str(form, "name"), email = str(form, "email").toLowerCase(), phone = str(form, "phone");
  if (name.length < 2) back(path, "error", "Enter the name for the tickets.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) back(path, "error", "Enter a valid email — your tickets are sent there.");
  if (str(form, "terms") !== "on") back(path, "error", "Please accept the terms and the organiser's refund policy.");
  const ev = await getEventBySlug(slug);
  if (!ev) back(path, "error", "This event isn't available for sale yet.");
  const lines = sel.split(",").flatMap((pair) => {
    const [tid = "", q] = pair.split(":");
    const quantity = Math.floor(Number(q));
    const id = isUuid(tid) ? tid : demoTicketTypeId(slug, tid);
    return Number.isFinite(quantity) && quantity > 0 && ev.types.some((t) => t.id === id) ? [{ ticket_type_id: id, quantity: Math.min(quantity, 20) }] : [];
  });
  if (!lines.length) back(path, "error", "Choose at least one ticket.");
  const uid = await currentUserId();
  const seats = form.getAll("seat").map(String).filter(isUuid).slice(0, 100);
  const r = await createOrder({ uid, eventId: ev.event.id, lines, email, name, phone: phone || undefined, promo: str(form, "promo").toUpperCase() || undefined, seats, attendees: String(form.get("attendees") ?? "").split(/\r?\n/) });
  if (!r.ok) back(path, "error", r.message);
  // Opt-in box (unticked by default): join the consent list. Never blocks the order.
  if (form.get("news") === "on") {
    await subscribe({ email, userId: uid, source: "checkout", isDemo: ev.event.is_demo }).then((t) => (t && !ev.event.is_demo ? sendWelcome(email, t) : undefined)).catch(() => undefined);
  }
  const jar = await cookies();
  jar.set("aa_last_order", r.orderId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 7, path: "/" });
  const total = await asService((c) => one<{ total: number }>(c, "select total from public.ticket_orders where id = $1", [r.orderId]));
  if (total?.total === 0) {
    await fulfilFreeOrder(r.orderId);
    redirect(`/pay/${r.orderId}?ok=${encodeURIComponent("You're in! Your tickets are below and in your email.")}`);
  }
  redirect(`/pay/${r.orderId}`);
}

/** Checkout step 2: start payment for a held order. */
export async function payOrderAction(form: FormData) {
  const orderId = str(form, "order");
  if (!isUuid(orderId)) redirect("/events");
  const path = `/pay/${orderId}`;
  const method = str(form, "method") === "card" ? "card" : "mpesa";
  let phone = str(form, "phone");
  if (method === "mpesa" && !mpesaViaPaystack()) { // Paystack asks for the number on its own page
    const n = normaliseKenyanPhone(phone);
    if (!n) back(path, "error", "Enter an M-Pesa number like 0712 345 678.");
    phone = n;
  }
  const v = await getViewer();
  const r = await startPayment({ uid: v?.id ?? null, target: { ticketOrderId: orderId }, method, phone, email: v?.email, idempotencyKey: str(form, "key") || newIdempotencyKey(), returnPath: path });
  if (!r.ok) back(path, "error", r.message);
  if (r.next === "redirect" && r.redirectUrl) redirect(r.redirectUrl);
  back(path, "ok", method === "mpesa" ? "Check your phone and enter your M-Pesa PIN to approve." : "Complete payment to continue.");
}

/** Re-check with the provider (the "I've paid" button and polling fallback). */
export async function refreshPaymentAction(form: FormData) {
  const intent = str(form, "intent");
  const ret = safeReturn(str(form, "return"));
  if (isUuid(intent)) await confirmIntent({ intentId: intent });
  redirect(ret);
}

/** Sandbox only: simulate the buyer's response on the phone or card page. */
export async function simulateAction(form: FormData) {
  if (!sandboxAllowed()) redirect("/");
  const ref = str(form, "ref");
  const outcome = (["succeeded", "failed", "cancelled", "timed_out"].includes(str(form, "outcome")) ? str(form, "outcome") : "failed") as "succeeded" | "failed" | "cancelled" | "timed_out";
  if (!/^SBX[A-Z0-9]+$/.test(ref)) redirect("/");
  await simulateSandbox(ref, outcome);
  await confirmIntent({ provider: "sandbox", reference: ref });
  redirect(safeReturn(str(form, "return")));
}

/** Ticket selector on database-only event pages → checkout. */
export async function selectTicketsAction(form: FormData) {
  const slug = str(form, "event");
  const sel = [...form.entries()].flatMap(([k, v]) => (k.startsWith("q_") && Number(v) > 0 && isUuid(k.slice(2)) ? [`${k.slice(2)}:${Math.floor(Number(v))}`] : [])).join(",");
  if (!sel) redirect(`/event/${slug}?error=${encodeURIComponent("Choose at least one ticket.")}`);
  redirect(`/checkout/${slug}?sel=${encodeURIComponent(sel)}`);
}
