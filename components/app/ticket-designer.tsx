"use client";
import { useMemo, useState } from "react";
import { MAX_QR_TEXT, cleanQrText, qrInk, qrSvg } from "@/lib/qr-brand";
import { TicketCard } from "@/components/ticket-card";
import { DEFAULT_TICKET_ACCENT, DEFAULT_TICKET_BG, MAX_TICKET_MESSAGE, TICKET_PRESETS, contrast, normaliseHex, ticketTheme } from "@/lib/ticket-theme";

/**
 * Fields for the ticket design form plus a live preview. Rendered inside the organiser's
 * server form, so the inputs post with it. The preview's QR code is a placeholder in the event's
 * branding: it has the same density as a real ticket code but is not signed, so gates refuse it.
 */
const SAMPLE = "AA2:SAMPLE" + "NOTATICKET".repeat(18);
export function TicketDesigner({ initial, event, qrTextOn }: {
  initial: { bg: string | null; accent: string | null; message: string; showCover: boolean; qrText: string; logo: string | null; cover: string | null };
  event: { title: string; when: string; venue: string; typeName: string; orgName: string };
  qrTextOn: boolean;
}) {
  const [bg, setBg] = useState(normaliseHex(initial.bg) ?? DEFAULT_TICKET_BG);
  const [accent, setAccent] = useState(normaliseHex(initial.accent) ?? DEFAULT_TICKET_ACCENT);
  const [message, setMessage] = useState(initial.message);
  const [showCover, setShowCover] = useState(initial.showCover);
  const [qrText, setQrText] = useState(initial.qrText);
  const logoUrl = initial.logo ? `/media/${initial.logo}` : null;
  const preview = useMemo(() => qrSvg(SAMPLE, { bg, accent, logo: logoUrl, text: qrText }), [bg, accent, logoUrl, qrText]);
  const ink = qrInk(bg, accent);
  const t = ticketTheme(bg, accent);
  const faint = contrast(accent, bg) < 1.6;
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,22rem)]">
      <div className="space-y-6">
        <fieldset>
          <legend className="text-sm font-bold text-navy">Start from a colour scheme</legend>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TICKET_PRESETS.map((p) => {
              const on = p.bg === bg && p.accent === accent;
              return (
                <button key={p.name} type="button" onClick={() => { setBg(p.bg); setAccent(p.accent); }} aria-pressed={on}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm ${on ? "border-navy bg-champagne font-bold" : "border-line bg-white hover:border-navy"}`}>
                  <span aria-hidden className="flex h-6 w-10 overflow-hidden rounded-md ring-1 ring-line"><span className="w-2/3" style={{ background: p.bg }} /><span className="w-1/3" style={{ background: p.accent }} /></span>
                  {p.name}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-bold text-navy">Background colour
            <span className="mt-2 flex items-center gap-3"><input type="color" name="bg" value={bg} onChange={(e) => setBg(e.target.value)} className="h-11 w-16 cursor-pointer rounded-lg border border-line bg-white p-1" />
              <code className="text-sm font-normal text-ink-2">{bg.toUpperCase()}</code></span>
          </label>
          <label className="block text-sm font-bold text-navy">Accent colour
            <span className="mt-2 flex items-center gap-3"><input type="color" name="accent" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-11 w-16 cursor-pointer rounded-lg border border-line bg-white p-1" />
              <code className="text-sm font-normal text-ink-2">{accent.toUpperCase()}</code></span>
          </label>
        </div>
        {t.label !== accent && (
          <p className="rounded-xl bg-champagne/60 p-3 text-sm text-ink-2" role="status">
            {faint ? "The accent is very close to the background, so the stripe will barely show. " : ""}
            Small text would be hard to read in the accent colour on this background, so the ticket uses {t.dark ? "white" : "dark navy"} text and keeps the accent for the stripe.
          </p>
        )}
        <label className="block text-sm font-bold text-navy">Message on the ticket <span className="font-normal text-ink-3">(optional)</span>
          <textarea name="message" value={message} onChange={(e) => setMessage(e.target.value.slice(0, MAX_TICKET_MESSAGE))} maxLength={MAX_TICKET_MESSAGE} rows={2}
            placeholder="Dress code: all white. Gates open at 6 pm." className="mt-2 block w-full rounded-xl border border-line bg-white px-3 py-2 text-base font-normal text-ink focus:border-navy focus:outline-none" />
          <span className="mt-1 block text-xs font-normal text-ink-3">{message.length}/{MAX_TICKET_MESSAGE} characters</span>
        </label>
        <label className="flex items-center gap-3 text-sm font-bold text-navy">
          <input type="checkbox" name="show_cover" checked={showCover} onChange={(e) => setShowCover(e.target.checked)} className="h-5 w-5 accent-navy" />
          Show the event&rsquo;s cover photo across the top{!initial.cover && <span className="font-normal text-ink-3"> (add one under Photos)</span>}
        </label>
        <fieldset className="rounded-xl border border-line p-4">
          <legend className="px-1 text-sm font-bold text-navy">Centre of the QR code</legend>
          <p className="text-sm text-ink-2">{initial.logo
            ? "Your ticket logo sits in the centre of every QR code."
            : "Upload a ticket logo below to put it in the centre, or add a short text. With neither, the Aisle & Arena mark is used."}</p>
          {!initial.logo && (qrTextOn ? (
            <label className="mt-3 block text-sm font-bold text-navy">Short text <span className="font-normal text-ink-3">(optional, up to {MAX_QR_TEXT} letters or numbers)</span>
              <input name="qr_text" value={qrText} onChange={(e) => setQrText(cleanQrText(e.target.value))} maxLength={MAX_QR_TEXT} placeholder="SAUTI"
                className="mt-2 block w-40 rounded-xl border border-line bg-white px-3 py-2 text-base font-bold uppercase tracking-wide text-ink focus:border-navy focus:outline-none" />
            </label>
          ) : <p className="mt-2 text-xs text-ink-3">Centre text is being switched on for your account.</p>)}
          <p className="mt-3 text-xs text-ink-3">The code is printed in {ink === bg ? "your background colour" : ink === accent ? "your accent colour" : "a darker shade of your colours"} on white, so gates can always scan it.</p>
        </fieldset>
      </div>
      <div>
        <p className="mb-3 text-sm font-bold text-navy">Preview</p>
        <TicketCard design={{ bg, accent, message: message.trim(), showCover, logo: initial.logo, cover: initial.cover }} typeName={event.typeName} title={event.title}
          when={event.when} venue={event.venue} logoAlt={`${event.orgName} logo`}>
          <div className="mx-auto w-52 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: preview }} />
          <p className="mt-1 text-center text-xs font-bold text-ink-3">Sample code, not valid for entry</p>
          <p className="mt-3 text-center text-sm">Guest name · Order AA-12345</p>
        </TicketCard>
        <p className="mt-3 text-xs text-ink-3">Every ticket gets its own code. It always stays dark on white, so gates scan it whatever colours you choose.</p>
      </div>
    </div>
  );
}
