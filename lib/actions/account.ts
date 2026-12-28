"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currencyExponent } from "@/lib/money";
import * as B from "@/lib/server/bookings";
import { asService, asUser } from "@/lib/server/db";
import { issueTicketCredentials } from "@/lib/server/ticketing";
import { back, minor, num, str } from "@/lib/server/flash";
import { newIdempotencyKey, startPayment } from "@/lib/server/payments";
import { clientIp, requireViewer } from "@/lib/server/session";
import { fileReport } from "@/lib/server/admin";

const uuid = (s: string) => (/^[0-9a-f-]{36}$/.test(s) ? s : "00000000-0000-0000-0000-000000000000");

export async function createProjectAction(form: FormData) {
  const v = await requireViewer("/account/events/new");
  const currency = str(form, "currency") || "KES";
  const budget = minor(form, "budget", currencyExponent(currency)) ?? 0;
  const title = str(form, "title");
  if (title.length < 2) back("/account/events/new", "error", "Give your event a name.");
  if (Number.isNaN(budget) || budget < 0) back("/account/events/new", "error", "Budget must be a number.");
  const r = await B.createProject(v.id, { title, occasion: str(form, "occasion"), city: str(form, "city"), eventDate: str(form, "date"), guests: num(form, "guests") ?? undefined, currency, budget });
  if (!r.ok) back("/account/events/new", "error", r.message);
  redirect(`/account/events/${r.data}?ok=${encodeURIComponent("Your workspace is ready. We added a starter checklist.")}`);
}

export async function workspaceAction(form: FormData) {
  const v = await requireViewer("/account");
  const projectId = uuid(str(form, "project"));
  const tab = str(form, "tab") || "overview";
  const path = `/account/events/${projectId}?tab=${tab}`;
  const op = str(form, "op");
  let r: { ok: boolean; message?: string } = { ok: true };
  if (op === "add") {
    const kind = str(form, "kind") as B.WorkspaceKind;
    const values: Record<string, string | number | null> = {};
    for (const [k, val] of form.entries()) if (!["op", "kind", "project", "tab"].includes(k) && typeof val === "string") values[k] = val.trim();
    if (kind === "budget") {
      const est = minor(form, "estimate", currencyExponent(str(form, "currency") || "KES"));
      if (est === null || Number.isNaN(est) || est < 0) back(path, "error", "Enter an estimate.");
      values.estimate = est;
    }
    if (kind === "guest") values.party_size = Math.max(1, Math.min(20, Number(values.party_size) || 1));
    const required = { task: "title", budget: "label", document: "title", schedule: "title", guest: "name", inspiration: "title" }[kind];
    if (!required || !String(values[required] ?? "").trim()) back(path, "error", "Fill in the required field.");
    r = await B.addWorkspaceItem(v.id, projectId, kind, values);
  } else if (op === "remove") r = await B.removeWorkspaceItem(v.id, str(form, "kind") as B.WorkspaceKind, uuid(str(form, "id")));
  else if (op === "toggle") r = await B.toggleTask(v.id, uuid(str(form, "id")));
  else if (op === "rsvp") r = await B.setRsvp(v.id, uuid(str(form, "id")), str(form, "rsvp"));
  else if (op === "invite") {
    const email = str(form, "email").toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) back(path, "error", "Enter a valid email.");
    r = await B.inviteCollaborator(v.id, projectId, email, (str(form, "permission") as "view" | "edit" | "manage") || "edit");
    if (r.ok) back(path, "ok", `Invitation saved. ${email} will see this event after signing in with that email.`);
  } else if (op === "budget_total") {
    const cur = str(form, "currency") || "KES";
    const total = minor(form, "budget_total", currencyExponent(cur));
    if (total === null || Number.isNaN(total) || total < 0) back(path, "error", "Enter a budget.");
    await asUser(v.id, (c) => c.query("update public.event_projects set budget_total = $2 where id = $1", [projectId, total]));
  }
  if (!r.ok) back(path, "error", r.message ?? "That did not work.");
  revalidatePath(`/account/events/${projectId}`);
  redirect(path);
}

export async function acceptInviteAction(form: FormData) {
  const v = await requireViewer("/account");
  const id = uuid(str(form, "project"));
  const r = await B.acceptInvite(v.id, id);
  if (!r.ok) back("/account", "error", r.message);
  redirect(`/account/events/${id}`);
}

export async function sendEnquiryAction(form: FormData) {
  const returnTo = str(form, "return") || "/account";
  const v = await requireViewer(returnTo);
  const currency = str(form, "currency") || "KES";
  const message = str(form, "message");
  if (message.length < 10) back(returnTo, "error", "Tell the professional a little more (at least 10 characters).");
  const r = await B.sendEnquiry(v.id, {
    organisationId: uuid(str(form, "organisation")), listingId: str(form, "listing") ? uuid(str(form, "listing")) : null,
    projectId: str(form, "project") ? uuid(str(form, "project")) : null, eventDate: str(form, "date") || undefined, guests: num(form, "guests") ?? undefined,
    budget: minor(form, "budget", currencyExponent(currency)) ?? undefined, currency, message, occasion: str(form, "occasion") || undefined, city: str(form, "city") || undefined,
  });
  if (!r.ok) back(returnTo, "error", r.message);
  redirect(`/account/enquiries/${r.data}?ok=${encodeURIComponent("Enquiry sent. You'll be notified when they reply.")}`);
}

export async function postMessageAction(form: FormData) {
  const path = str(form, "return");
  const v = await requireViewer(path);
  const body = str(form, "body");
  if (!body) back(path, "error", "Write a message first.");
  const r = await B.postMessage(v.id, uuid(str(form, "conversation")), body.slice(0, 5000));
  if (!r.ok) back(path, "error", r.message);
  if (r.data.contactDetected) back(path, "ok", "Message sent. Tip: payments made through Aisle & Arena are protected — sharing contact details to pay outside the platform removes that protection.");
  redirect(path);
}

export async function acceptQuoteAction(form: FormData) {
  const path = str(form, "return");
  const v = await requireViewer(path);
  if (str(form, "agree") !== "on") back(path, "error", "Please confirm you accept the quotation terms and cancellation policy.");
  const r = await B.acceptQuotation(v.id, uuid(str(form, "version")), await clientIp());
  if (!r.ok) back(path, "error", r.message);
  redirect(`/account/bookings/${r.data}?ok=${encodeURIComponent("Quotation accepted. Pay the deposit to confirm your booking.")}`);
}

export async function withdrawEnquiryAction(form: FormData) {
  const path = str(form, "return");
  const v = await requireViewer(path);
  const r = await B.setEnquiryStatus(v.id, uuid(str(form, "enquiry")), "closed_withdrawn");
  back(path, r.ok ? "ok" : "error", r.ok ? "Enquiry withdrawn." : r.message);
}

export async function payBookingAction(form: FormData) {
  const bookingId = uuid(str(form, "booking"));
  const path = `/account/bookings/${bookingId}`;
  const v = await requireViewer(path);
  const method = str(form, "method") === "card" ? "card" : "mpesa";
  const r = await startPayment({ uid: v.id, target: { bookingId, scheduleItemId: uuid(str(form, "item")) }, method, phone: str(form, "phone"), email: v.email, idempotencyKey: str(form, "key") || newIdempotencyKey(), returnPath: path });
  if (!r.ok) back(path, "error", r.message);
  if (r.next === "redirect" && r.redirectUrl) redirect(r.redirectUrl);
  redirect(`/pay/${r.intentId}?return=${encodeURIComponent(path)}`);
}

export async function bookingAction(form: FormData) {
  const bookingId = uuid(str(form, "booking"));
  const path = str(form, "return") || `/account/bookings/${bookingId}`;
  const v = await requireViewer(path);
  const op = str(form, "op");
  let msg = "Done.";
  let r: { ok: boolean; message?: string };
  if (op === "confirm") { r = await B.confirmCompletion(v.id, bookingId); msg = "Thanks — the booking is complete."; }
  else if (op === "delivered") { r = await B.markDelivered(v.id, bookingId); msg = "Marked as delivered. The customer has been asked to confirm."; }
  else if (op === "cancel") {
    if (str(form, "agree") !== "on") back(path, "error", "Confirm that you understand the cancellation policy.");
    const res = await B.cancelBooking(v.id, bookingId, str(form, "reason") || "Cancelled");
    r = res;
    if (res.ok) msg = res.data.refundable > 0 ? `Booking cancelled. Refund due: ${res.data.pct}% — finance will process it to your original payment method.` : "Booking cancelled. No refund is due under the policy.";
  } else if (op === "dispute") {
    const reason = str(form, "reason");
    if (reason.length < 10) back(path, "error", "Describe the problem (at least 10 characters).");
    r = await B.openDispute(v.id, bookingId, reason);
    msg = "Dispute opened. Related payouts are frozen while our team reviews it.";
  } else if (op === "review") {
    const body = str(form, "body");
    r = await B.submitReview(v.id, { bookingId, rating: Math.max(1, Math.min(5, Number(str(form, "rating")) || 5)), title: str(form, "title"), body });
    msg = "Thank you — your review is published.";
  } else if (op === "etims") {
    r = await B.setEtimsNumber(v.id, bookingId, str(form, "etims").slice(0, 60));
    msg = "eTIMS invoice number saved.";
  } else r = { ok: false, message: "Unknown action." };
  back(path, r.ok ? "ok" : "error", r.ok ? msg : (r.message ?? "That did not work."));
}

/** Review an event you attended (a checked-in ticket on your own order), from the tickets page. */
export async function reviewEventAction(form: FormData) {
  const v = await requireViewer("/account/tickets");
  const orderId = str(form, "order");
  const body = str(form, "body");
  if (body.length < 20) back("/account/tickets", "error", "Write at least 20 characters so others can learn from your review.");
  const r = await B.submitReview(v.id, { orderId, rating: Math.max(1, Math.min(5, Number(str(form, "rating")) || 5)), title: str(form, "title"), body });
  back("/account/tickets", r.ok ? "ok" : "error", r.ok ? "Thank you — your review is published." : (r.message ?? "That did not work."));
}

export async function transferTicketAction(form: FormData) {
  const v = await requireViewer("/account/tickets");
  const email = str(form, "email").toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) back("/account/tickets", "error", "Enter the recipient's email.");
  if (email === v.email) back("/account/tickets", "error", "That is your own email.");
  try {
    await asUser(v.id, (c) => c.query("insert into public.ticket_transfers (ticket_id, from_user, to_email) values ($1, $2, $3)", [uuid(str(form, "ticket")), v.id, email]));
  } catch {
    back("/account/tickets", "error", "This ticket cannot be transferred (it may be used, already offered, or the organiser does not allow transfers).");
  }
  back("/account/tickets", "ok", `Transfer offered to ${email}. It completes when they sign in and accept; until then your ticket stays valid.`);
}

export async function cancelTransferAction(form: FormData) {
  const v = await requireViewer("/account/tickets");
  await asUser(v.id, (c) => c.query("update public.ticket_transfers set status = 'cancelled' where ticket_id = $1 and from_user = $2 and status = 'pending'", [uuid(str(form, "ticket")), v.id]));
  back("/account/tickets", "ok", "Transfer cancelled.");
}

export async function acceptTransferAction(form: FormData) {
  const v = await requireViewer("/account/tickets");
  try {
    const id = await asUser(v.id, async (c) => (await c.query<{ id: string }>("select public.accept_ticket_transfer($1) as id", [uuid(str(form, "transfer"))])).rows[0]!.id);
    // The new ticket gets a fresh credential (version + 1); the old QR is now superseded.
    await asService(async (c) => {
      const t = await c.query<{ order_id: string }>("select order_id from public.tickets where id = $1", [id]);
      if (t.rows[0]) await issueTicketCredentials(c, t.rows[0].order_id);
    });
  } catch (e) {
    back("/account/tickets", "error", (e as Error).message);
  }
  back("/account/tickets", "ok", "Ticket received. The previous holder's QR code no longer works.");
}

export async function reportAction(form: FormData) {
  const path = str(form, "return") || "/";
  const v = await requireViewer(path);
  const r = await fileReport(v.id, str(form, "entity_type"), str(form, "entity_id"), str(form, "reason") || "other", str(form, "detail").slice(0, 2000));
  back(path, r.ok ? "ok" : "error", r.ok ? "Thanks — our trust & safety team will review this." : r.message);
}

export async function notificationPrefsAction(form: FormData) {
  const v = await requireViewer("/account/notifications");
  const on = (k: string) => form.get(k) === "on";
  const { savePrefs } = await import("@/lib/server/reminders");
  await savePrefs(v.id, { email: on("email"), sms: on("sms"), event_reminders: on("event_reminders"), payment_reminders: on("payment_reminders"), booking_reminders: on("booking_reminders"), marketing_email: on("marketing_email") });
  revalidatePath("/[lang]/account/notifications", "page");
  back("/account/notifications", "ok", "Notification settings saved.");
}
