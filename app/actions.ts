"use server";

import { deliverLead } from "@/lib/leads";
import { listReady, sendWelcome, subscribe as addToList } from "@/lib/server/marketing";
import { applicationSchema, enquirySchema, newsletterSchema } from "@/lib/schemas";

export type FormState = { status: "idle" | "ok" | "error"; errors?: Record<string, string>; message?: string };

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}

export async function subscribe(_: FormState, form: FormData): Promise<FormState> {
  const parsed = newsletterSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error.issues) };
  // With the consent list in place, sign-ups join it and get the first welcome email straight away;
  // before that (migration 0027 not applied), they are forwarded to the leads inbox as before.
  if (await listReady()) {
    const token = await addToList({ email: parsed.data.email, source: "newsletter" });
    if (token) await sendWelcome(parsed.data.email, token);
    return { status: "ok" };
  }
  const res = await deliverLead("newsletter signup", { email: parsed.data.email });
  return res.ok ? { status: "ok" } : { status: "error", message: "delivery" };
}

export async function sendEnquiry(_: FormState, form: FormData): Promise<FormState> {
  const parsed = enquirySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error.issues) };
  const { website: _hp, ...data } = parsed.data;
  const res = await deliverLead("quotation request", data);
  return res.ok ? { status: "ok" } : { status: "error", message: "delivery" };
}

export async function apply(_: FormState, form: FormData): Promise<FormState> {
  const parsed = applicationSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error.issues) };
  const { website: _hp, ...data } = parsed.data;
  const res = await deliverLead(`${data.kind} application`, data);
  return res.ok ? { status: "ok" } : { status: "error", message: "delivery" };
}
