import { z } from "zod";

/** Shared Zod schemas — used by server actions and (where helpful) client validation. */
export const email = z.string().trim().toLowerCase().email().max(254);

export const newsletterSchema = z.object({ email, website: z.string().max(0).optional() });

export const enquirySchema = z.object({
  vendor: z.string().min(1).max(120),
  name: z.string().trim().min(2).max(120),
  email,
  phone: z.string().trim().max(32).regex(/^[+\d\s()-]*$/).optional().or(z.literal("")),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  guests: z.coerce.number().int().min(1).max(100000).optional().or(z.literal("").transform(() => undefined)),
  message: z.string().trim().min(10).max(4000),
  website: z.string().max(0).optional(), // honeypot
});

export const applicationSchema = z.object({
  kind: z.enum(["vendor", "organiser"]),
  business: z.string().trim().min(2).max(160),
  name: z.string().trim().min(2).max(120),
  email,
  phone: z.string().trim().max(32).regex(/^[+\d\s()-]*$/).optional().or(z.literal("")),
  country: z.string().length(2),
  city: z.string().trim().min(2).max(80),
  category: z.string().trim().max(80).optional().or(z.literal("")),
  website: z.string().max(0).optional(),
  links: z.string().trim().max(500).optional().or(z.literal("")),
  consent: z.literal("on"),
});
