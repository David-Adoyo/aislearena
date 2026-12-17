/**
 * Enquiry / quotation / booking state machines (masterplan D2). The database enforces
 * the same transitions with triggers; this module drives the UI (which actions to show)
 * and is unit-tested so the two stay in step.
 */

export type EnquiryStatus = "open" | "responded" | "quoted" | "closed_converted" | "closed_declined" | "closed_expired" | "closed_withdrawn";
export type BookingStatus =
  | "pending_payment" | "confirmed" | "in_service" | "completed" | "closed"
  | "cancelled_by_customer" | "cancelled_by_vendor" | "no_show" | "disputed" | "resolved";
export type PaymentState = "unpaid" | "deposit_paid" | "partially_paid" | "paid" | "overdue";

const enquiryNext: Record<EnquiryStatus, EnquiryStatus[]> = {
  open: ["responded", "quoted", "closed_declined", "closed_expired", "closed_withdrawn"],
  responded: ["quoted", "closed_declined", "closed_expired", "closed_withdrawn"],
  quoted: ["quoted", "closed_converted", "closed_declined", "closed_expired", "closed_withdrawn"],
  closed_converted: [], closed_declined: [], closed_expired: [], closed_withdrawn: [],
};

const bookingNext: Record<BookingStatus, BookingStatus[]> = {
  pending_payment: ["confirmed", "cancelled_by_customer", "cancelled_by_vendor"],
  confirmed: ["in_service", "completed", "cancelled_by_customer", "cancelled_by_vendor", "no_show", "disputed"],
  in_service: ["completed", "disputed", "no_show"],
  completed: ["closed", "disputed"],
  disputed: ["resolved"],
  resolved: ["closed"],
  closed: [], cancelled_by_customer: [], cancelled_by_vendor: [], no_show: [],
};

export const canTransitionEnquiry = (from: EnquiryStatus, to: EnquiryStatus) => enquiryNext[from].includes(to);
export const canTransitionBooking = (from: BookingStatus, to: BookingStatus) => bookingNext[from].includes(to);

/** Payment state is derived, never stored independently of amounts. */
export function derivePaymentState(b: { total: number; deposit: number; paid: number; nextDue?: string | null; graceDays?: number }, today = new Date()): PaymentState {
  if (b.paid >= b.total && b.total > 0) return "paid";
  if (b.nextDue) {
    const due = new Date(b.nextDue);
    due.setDate(due.getDate() + (b.graceDays ?? 0));
    if (due.getTime() < today.getTime() && b.paid < b.total) return "overdue";
  }
  if (b.paid === 0) return "unpaid";
  if (b.paid >= b.deposit && b.paid === b.deposit) return "deposit_paid";
  return "partially_paid";
}

/** Completion rule: vendor delivered + customer confirmed, or auto after N hours with no dispute. */
export function isCompletable(b: { status: BookingStatus; serviceEnd?: string | null; vendorDelivered: boolean; customerConfirmed: boolean }, autoHours: number, now = new Date()) {
  if (!["confirmed", "in_service"].includes(b.status)) return false;
  if (b.vendorDelivered && b.customerConfirmed) return true;
  if (b.serviceEnd && new Date(b.serviceEnd).getTime() + autoHours * 3_600_000 < now.getTime()) return true;
  return false;
}

export const bookingLabels: Record<BookingStatus, string> = {
  pending_payment: "Awaiting deposit", confirmed: "Confirmed", in_service: "In service", completed: "Completed", closed: "Closed",
  cancelled_by_customer: "Cancelled by customer", cancelled_by_vendor: "Cancelled by vendor", no_show: "No-show", disputed: "In dispute", resolved: "Resolved",
};

export const enquiryLabels: Record<EnquiryStatus, string> = {
  open: "New", responded: "Replied", quoted: "Quoted", closed_converted: "Booked", closed_declined: "Declined", closed_expired: "Expired", closed_withdrawn: "Withdrawn",
};
