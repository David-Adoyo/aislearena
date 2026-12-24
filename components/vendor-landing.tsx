import { categories } from "@/config/categories";
import { countries } from "@/config/markets";
import type { Dictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { vendorPitch } from "@/content/vendor-pitch";
import { ApplicationForm } from "./forms";
import { Collage } from "./collage";
import { Breadcrumbs, Container } from "./ui";

/**
 * "List your business": the page professional ads land on. Built to make the case in the first
 * screen (who it's for, that it's free, the founding rate) and keep the form one tap away.
 */
export function VendorLanding({ locale, t }: { locale: Locale; t: Dictionary }) {
  const L = (p: string) => localePath(locale, p);
  const lang = locale === "sw" ? "sw" : "en";
  const x = vendorPitch[lang];
  const pill = "inline-flex items-center rounded-full px-7 py-4 text-sm font-semibold uppercase tracking-[0.08em] transition-colors";

  return (
    <div lang={lang}>
      {/* Poster hero */}
      <section aria-labelledby="pitch-title" className="paper relative overflow-hidden bg-navy text-white">
        <Collage variant="hero" />
        <Container className="relative pb-20 pt-8 sm:pb-24">
          <div className="on-dark [&_a]:text-white/80 [&_li]:text-white/80 [&_span]:text-white/80"><Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.listBusiness }]} /></div>
          <div className="mx-auto mt-14 max-w-4xl text-center">
            <p className="eyebrow !text-apricot">{x.eyebrow}</p>
            <h1 id="pitch-title" className="display caps mt-6 text-[2.5rem] leading-[0.95] min-[400px]:text-[3rem] sm:text-[5rem] lg:text-[6.2rem]">
              {x.titleA}<br /><span className="text-apricot">{x.titleB}</span>
            </h1>
            <p className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">{x.lead}</p>
            <div className="mt-9 flex flex-col items-center gap-3">
              <a href="#apply" className={`${pill} bg-apricot text-navy hover:bg-white`}>{x.cta}</a>
              <p className="text-sm text-white/70">{x.ctaNote}</p>
            </div>
            <dl className="relative z-10 mx-auto mt-12 grid max-w-3xl grid-cols-1 border-t border-white/40 bg-navy pb-2 pt-6 sm:grid-cols-3">
              {x.facts.map(([k, v]) => (
                <div key={k} className="py-2">
                  <dt className="eyebrow !text-white/60">{k}</dt>
                  <dd className="display caps mt-1 text-xl text-white sm:text-2xl">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </section>

      {/* Who it's for, set like a line-up */}
      <section aria-labelledby="trades" className="paper bg-apricot py-20 sm:py-24">
        <Container className="max-w-5xl text-center">
          <h2 id="trades" className="eyebrow !text-navy">{x.tradesTitle}</h2>
          <p className="display caps mt-6 text-[1.6rem] leading-[1.15] min-[400px]:text-[2rem] sm:text-[2.8rem]">
            {x.trades.map((w, i) => <span key={w}><span className="whitespace-nowrap">{w}{i < x.trades.length - 1 && <span className="ms-2 text-navy/40 sm:ms-3" aria-hidden>•</span>}</span>{i < x.trades.length - 1 && " "}</span>)}
          </p>
        </Container>
      </section>

      {/* Three steps */}
      <section aria-labelledby="how" className="py-20 sm:py-28">
        <Container>
          <h2 id="how" className="display caps text-center text-[1.9rem] leading-none min-[400px]:text-[2.4rem] sm:text-[3.6rem]">{x.howTitle}</h2>
          <ol className="mt-14 grid gap-px bg-navy md:grid-cols-3">
            {x.steps.map(([h, b], i) => (
              <li key={h} className={i === 1 ? "min-w-0 bg-navy p-7 text-white sm:p-10" : "min-w-0 bg-white p-7 sm:p-10"}>
                <h3 className={`display caps text-[2rem] leading-none min-[400px]:text-[2.6rem] sm:text-[3.2rem] ${i === 1 ? "text-apricot" : ""}`}>{h}</h3>
                <p className={`mt-4 leading-relaxed ${i === 1 ? "text-white/85" : "text-ink-2"}`}>{b}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Costs, plainly */}
      <section aria-labelledby="cost" className="bg-mist py-20 sm:py-28">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 id="cost" className="display caps text-[1.9rem] leading-none min-[400px]:text-[2.4rem] sm:text-[3.4rem]">{x.costTitle}</h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-2">{x.costLead}</p>
          </div>
          <table className="w-full border-t-2 border-navy text-start">
            <tbody>
              {x.costRows.map(([k, v]) => (
                <tr key={k} className="border-b border-navy/20">
                  <th scope="row" className="py-5 pe-4 text-start font-medium">{k}</th>
                  <td className="display caps py-5 text-end text-2xl sm:text-3xl">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Container>
      </section>

      {/* What you get */}
      <section aria-labelledby="get" className="paper bg-navy py-20 text-white sm:py-28">
        <Container className="max-w-4xl">
          <h2 id="get" className="display caps text-center text-[1.9rem] leading-none text-apricot min-[400px]:text-[2.4rem] sm:text-[3.4rem]">{x.getTitle}</h2>
          <ul className="mt-12 border-t border-white/30">
            {x.gets.map((g) => (
              <li key={g} className="flex gap-4 border-b border-white/30 py-5 text-lg">
                <span className="mt-2.5 h-2.5 w-2.5 shrink-0 rounded-full bg-apricot" aria-hidden />
                {g}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Application */}
      <section id="apply" aria-labelledby="apply-title" className="scroll-mt-24 py-20 sm:py-28">
        <Container className="grid gap-12 lg:grid-cols-[1fr_560px]">
          <div>
            <h2 id="apply-title" className="display caps text-[2.2rem] leading-none min-[400px]:text-[2.8rem] sm:text-[4rem]">{x.applyTitle}</h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-2">{x.applyLead}</p>
            <h3 className="eyebrow mt-14">{x.faqTitle}</h3>
            <div className="mt-4 border-t-2 border-navy">
              {x.faqs.map(([q, a]) => (
                <details key={q} className="group border-b border-navy/20 py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                    {q}<span className="text-xl transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-ink-2">{a}</p>
                </details>
              ))}
            </div>
          </div>
          <div className="h-fit border-2 border-navy bg-white p-6 sm:p-8" lang="en">
            <ApplicationForm
              kind="vendor"
              countries={countries.map((c) => ({ code: c.code, name: c.name }))}
              categories={categories.map((c) => ({ slug: c.slug, name: c.name.en }))}
              labels={{
                business: "Business name", name: "Your name", email: "Work email", phone: "Phone (optional)",
                country: "Country", city: "City", category: "Main service", links: "Website or social profile (optional)",
                consent: "I agree to be contacted about my application and accept the privacy notice.", submit: "Submit application", sending: "Sending…",
                done: "Thank you — your application is in. We'll be in touch within two working days.", error: "Please check the highlighted fields.",
              }}
            />
          </div>
        </Container>
      </section>

      {/* Always-visible call to action on phones */}
      <div className="sticky bottom-0 z-30 border-t border-navy/10 bg-white/95 p-3 backdrop-blur lg:hidden">
        <a href="#apply" className={`${pill} w-full justify-center bg-navy text-white`}>{x.stickyCta}</a>
      </div>
    </div>
  );
}
