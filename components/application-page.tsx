import { Check } from "lucide-react";
import { categories } from "@/config/categories";
import { countries } from "@/config/markets";
import type { Dictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { ApplicationForm } from "./forms";
import { Plate } from "./plate";
import { slotPhoto } from "@/config/photos";
import { Breadcrumbs, Container } from "./ui";

export function ApplicationPage({ kind, locale, t, title, lead, points }: { kind: "vendor" | "organiser"; locale: Locale; t: Dictionary; title: string; lead: string; points: string[] }) {
  const L = (p: string) => localePath(locale, p);
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: title }]} />
      <div className="mt-10 grid gap-14 lg:grid-cols-[1fr_520px]">
        <div>
          <p className="eyebrow">{t.nav.forBusiness}</p>
          <h1 className="display mt-4 text-[2.6rem] leading-[1.04] sm:text-[3.6rem]">{title}</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2">{lead}</p>
          <ul className="mt-10 space-y-4">
            {points.map((p) => <li key={p} className="flex gap-3 text-[1.02rem]"><Check className="mt-1 h-5 w-5 shrink-0 text-olive" aria-hidden />{p}</li>)}
          </ul>
          <Plate photo={slotPhoto(`apply.${kind}`)?.src} sizes="(min-width: 1024px) 40vw, 1px" motif={kind === "vendor" ? "lens" : "note"} tone={kind === "vendor" ? "olive" : "charcoal"} seed={kind} className="mt-12 hidden aspect-[16/9] rounded-[var(--radius-xl)] lg:block" />
        </div>
        <div className="h-fit rounded-[var(--radius-xl)] border border-sand bg-white p-6 sm:p-8" lang="en">
          <h2 className="display text-2xl">Apply in two minutes</h2>
          <p className="mb-6 mt-2 text-sm text-ink-2">We review every application personally and reply within two working days.</p>
          <ApplicationForm
            kind={kind}
            countries={countries.map((c) => ({ code: c.code, name: c.name })).sort((a, b) => a.name.localeCompare(b.name))}
            categories={kind === "vendor" ? categories.map((c) => ({ slug: c.slug, name: c.name.en })) : undefined}
            labels={{
              business: kind === "vendor" ? "Business name" : "Organisation name", name: "Your name", email: "Work email", phone: "Phone (optional)",
              country: "Country", city: "City", category: "Main service", links: "Website or social profile (optional)",
              consent: "I agree to be contacted about my application and accept the privacy notice.", submit: "Submit application", sending: "Sending…",
              done: "Thank you — your application is in. We'll be in touch within two working days.", error: "Please check the highlighted fields.",
            }}
          />
        </div>
      </div>
    </Container>
  );
}
