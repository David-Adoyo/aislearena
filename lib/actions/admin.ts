"use server";

import * as A from "@/lib/server/admin";
import * as F from "@/lib/server/finance";
import { back, num, str } from "@/lib/server/flash";
import { requireStaff } from "@/lib/server/session";

const uuid = (s: string) => (/^[0-9a-f-]{36}$/.test(s) ? s : "00000000-0000-0000-0000-000000000000");
type R = { ok: boolean; message?: string };
const done = (path: string, r: R, ok: string): never => back(path, r.ok ? "ok" : "error", r.ok ? ok : (r.message ?? "That did not work."));

export async function verificationDecision(form: FormData) {
  const v = await requireStaff("/admin/verification", ["trust_safety", "operations"]);
  const approve = str(form, "decision") === "approve";
  const reason = str(form, "reason");
  if (!approve && reason.length < 5) back("/admin/verification", "error", "Give the applicant a reason when rejecting.");
  done("/admin/verification", await A.decideVerification(v.id, uuid(str(form, "id")), approve, reason), approve ? "Verification approved." : "Verification rejected; the applicant has been told why.");
}

export async function eventDecision(form: FormData) {
  const v = await requireStaff("/admin/events", ["trust_safety", "operations"]);
  const approve = str(form, "decision") === "approve";
  const note = str(form, "note");
  if (!approve && note.length < 5) back("/admin/events", "error", "Tell the organiser what to change.");
  done("/admin/events", await A.reviewEvent(v.id, uuid(str(form, "id")), approve, note), approve ? "Event approved and on sale." : "Event returned to the organiser.");
}

export async function disputeDecision(form: FormData) {
  const v = await requireStaff("/admin/disputes", ["trust_safety", "operations", "support"]);
  const outcome = str(form, "outcome") === "resolved_customer" ? "resolved_customer" : "resolved_vendor";
  const note = str(form, "note");
  if (note.length < 5) back("/admin/disputes", "error", "Record the reasoning for the decision.");
  done("/admin/disputes", await A.resolveDispute(v.id, uuid(str(form, "id")), outcome, note), outcome === "resolved_customer" ? "Resolved for the customer — refund queued for finance approval." : "Resolved for the professional.");
}

export async function reportDecision(form: FormData) {
  const v = await requireStaff("/admin/reports", ["trust_safety", "support"]);
  const status = str(form, "status") === "actioned" ? "actioned" : "dismissed";
  done("/admin/reports", await A.handleReport(v.id, uuid(str(form, "id")), status), `Report ${status}.`);
}

export async function approvePayoutAction(form: FormData) {
  const v = await requireStaff("/admin/payouts", ["finance"]);
  done("/admin/payouts", await F.approvePayout(v.id, uuid(str(form, "id"))), "Approval recorded.");
}

export async function processRefundAction(form: FormData) {
  const v = await requireStaff("/admin/refunds", ["finance", "support"]);
  done("/admin/refunds", await F.processRefund(v.id, uuid(str(form, "id"))), "Refund processed.");
}

export async function importStatementAction(form: FormData) {
  const v = await requireStaff("/admin/reconciliation", ["finance"]);
  const file = form.get("file");
  const csv = file instanceof File && file.size > 0 ? await file.text() : str(form, "csv");
  if (!csv || csv.length > 2_000_000) back("/admin/reconciliation", "error", "Attach a CSV statement (max 2 MB).");
  const r = await F.importStatement(v.id, { provider: str(form, "provider") || "mpesa", date: str(form, "date") || new Date().toISOString().slice(0, 10), fileName: file instanceof File ? file.name : "pasted.csv", csv });
  if (!r.ok) back("/admin/reconciliation", "error", r.message);
  back("/admin/reconciliation", "ok", `Statement imported: ${r.data.matched} matched, ${r.data.exceptions} exceptions to review.`);
}

export async function resolveExceptionAction(form: FormData) {
  const v = await requireStaff("/admin/reconciliation", ["finance"]);
  const note = str(form, "resolution");
  if (note.length < 3) back("/admin/reconciliation", "error", "Describe the resolution.");
  done("/admin/reconciliation", await F.resolveException(v.id, uuid(str(form, "id")), note), "Exception resolved.");
}

export async function proposeFeeAction(form: FormData) {
  const v = await requireStaff("/admin/fees", ["finance"]);
  const pct = num(form, "pct");
  if (pct === null || pct < 0 || pct > 50) back("/admin/fees", "error", "Percentage must be between 0 and 50.");
  const kind = str(form, "kind") === "ticket_fee" ? "ticket_fee" : "service_commission";
  const scope = ["global", "category", "organisation", "promotion"].includes(str(form, "scope")) ? str(form, "scope") : "global";
  done("/admin/fees", await A.proposeFeeRule(v.id, { kind, scope, scopeValue: scope === "global" ? null : str(form, "scope_value") || null, pctBps: Math.round(pct * 100), fixedAmount: 0 }), "Proposed. A different finance team member must approve it before it takes effect.");
}

export async function approveFeeAction(form: FormData) {
  const v = await requireStaff("/admin/fees", ["finance"]);
  done("/admin/fees", await A.approveFeeRule(v.id, uuid(str(form, "id"))), "Fee rule approved and active from now. Existing bookings keep their snapshotted rate.");
}

export async function saveTemplateAction(form: FormData) {
  const v = await requireStaff("/admin/notifications", ["operations", "content", "support"]);
  done("/admin/notifications", await A.saveTemplate(v.id, str(form, "key"), str(form, "subject").slice(0, 200), str(form, "body").slice(0, 4000)), "Template saved.");
}
