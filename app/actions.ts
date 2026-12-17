"use server";

import { deliverLead } from "@/lib/leads";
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
