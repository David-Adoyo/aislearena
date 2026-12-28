import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui";
import { resolveLocale } from "@/lib/page";
import { unsubscribeByToken } from "@/lib/server/marketing";

export const dynamic = "force-dynamic";

const COPY = {
  en: {
    title: "Unsubscribe from Aisle & Arena news", lead: "You'll stop getting news and offers by email. Tickets, receipts, sign-in codes and the reminders you've switched on still arrive.",
    button: "Unsubscribe", done: "You're unsubscribed", doneLead: "You won't get news or offers from us by email any more. Changed your mind? Tick the news box at checkout or in your account settings.",
    bad: "This unsubscribe link isn't valid", badLead: "It may be incomplete. Use the link in your latest email, or turn news off in your account's notification settings.", home: "Back to Aisle & Arena",
  },
  sw: {
    title: "Jiondoe kwenye habari za Aisle & Arena", lead: "Hutapokea tena habari na ofa kwa barua pepe. Tiketi, risiti, misimbo ya kuingia na vikumbusho ulivyowasha bado vitafika.",
    button: "Jiondoe", done: "Umejiondoa", doneLead: "Hutapokea tena habari wala ofa kutoka kwetu kwa barua pepe. Umebadili nia? Weka alama kwenye kisanduku cha habari wakati wa kununua au kwenye mipangilio ya akaunti yako.",
    bad: "Kiungo hiki cha kujiondoa si sahihi", badLead: "Huenda hakijakamilika. Tumia kiungo kwenye barua pepe yako ya hivi karibuni, au zima habari kwenye mipangilio ya arifa ya akaunti yako.", home: "Rudi Aisle & Arena",
  },
} as const;

export async function generateMetadata({ params }: PageProps<"/[lang]/unsubscribe">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  return { title: COPY[locale === "sw" ? "sw" : "en"].title, robots: { index: false, follow: false } };
}

async function unsubscribeAction(form: FormData) {
  "use server";
  const t = String(form.get("t") ?? "");
  const lang = form.get("lang") === "sw" ? "/sw" : "";
  const email = await unsubscribeByToken(t);
  redirect(`${lang}/unsubscribe?${email ? "done=1" : `t=${encodeURIComponent(t)}&bad=1`}`);
}

/** Opening the link only asks for confirmation, so link scanners in mail apps can't unsubscribe anyone. */
export default async function Unsubscribe({ params, searchParams }: PageProps<"/[lang]/unsubscribe">) {
  const { locale, L } = await resolveLocale(params);
  const sp = await searchParams;
  const c = COPY[locale === "sw" ? "sw" : "en"];
  const token = typeof sp.t === "string" && /^[0-9a-f-]{36}$/i.test(sp.t) ? sp.t : "";
  const state = sp.done ? "done" : !token || sp.bad ? "bad" : "ask";
  return (
    <Container className="max-w-xl py-24 text-center">
      <h1 className="display text-4xl text-navy sm:text-5xl">{state === "done" ? c.done : state === "bad" ? c.bad : c.title}</h1>
      <p className="mt-5 text-base leading-relaxed text-ink-2">{state === "done" ? c.doneLead : state === "bad" ? c.badLead : c.lead}</p>
      {state === "ask" ? (
        <form action={unsubscribeAction} className="mt-8">
          <input type="hidden" name="t" value={token} />
          <input type="hidden" name="lang" value={locale} />
          <button type="submit" className="rounded-full bg-navy px-7 py-3 text-sm font-semibold text-white hover:bg-navy-2">{c.button}</button>
        </form>
      ) : (
        <a href={L("/")} className="mt-8 inline-block rounded-full bg-apricot px-7 py-3 text-sm font-semibold text-navy">{c.home}</a>
      )}
    </Container>
  );
}
