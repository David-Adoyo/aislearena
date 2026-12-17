"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type Result = { accepted: boolean; reason: string; holder?: string; ticket_type?: string; first_scan_at?: string | null; first_scan_gate?: string | null };
type Lookup = { id: string; holder_name: string; status: string; type_name: string; reference: string };

const reasons: Record<string, string> = {
  accepted: "Admitted", already_checked_in: "Already checked in", forged: "Fake or altered code", unreadable: "Not an Aisle & Arena ticket",
  wrong_event: "Ticket for a different event", superseded: "Old code — ticket was transferred", revoked: "Ticket cancelled", refunded: "Ticket refunded",
  not_found: "Ticket not found", gate_not_permitted: "Wrong gate for this ticket", not_authorised: "You're not gate staff for this event", error: "Couldn't check — try again",
  event_not_live: "Event is not open for entry", network: "No connection — try again",
};

declare global {
  // Minimal typing for the Shape Detection API (Chromium/Android).
  interface Window { BarcodeDetector?: new (o: { formats: string[] }) => { detect(src: CanvasImageSource): Promise<{ rawValue: string }[]> } }
}

export function Scanner({ eventId, title, gates, demo }: { eventId: string; title: string; gates: { id: string; name: string }[]; demo: boolean }) {
  const [gate, setGate] = useState(gates[0]?.id ?? "");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState<"off" | "on" | "unsupported" | "denied">("off");
  const [manual, setManual] = useState("");
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Lookup[]>([]);
  const [count, setCount] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const last = useRef<{ token: string; at: number }>({ token: "", at: 0 });
  const busyRef = useRef(false);

  const call = useCallback(async (body: Record<string, unknown>) => {
    const r = await fetch("/api/scan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event: eventId, gate: gate || null, ...body }) });
    return r.json();
  }, [eventId, gate]);

  const submit = useCallback(async (token: string) => {
    if (busyRef.current) return;
    const now = Date.now();
    if (token === last.current.token && now - last.current.at < 3000) return; // same code still in view
    last.current = { token, at: now };
    busyRef.current = true; setBusy(true);
    try {
      const r: Result = await call({ token });
      setResult(r);
      if (r.accepted) setCount((n) => n + 1);
      navigator.vibrate?.(r.accepted ? 80 : [60, 60, 60]);
    } catch { setResult({ accepted: false, reason: "network" }); }
    finally { busyRef.current = false; setBusy(false); }
  }, [call]);

  useEffect(() => {
    if (camera !== "on") return;
    let stream: MediaStream | null = null, raf = 0, stopped = false;
    (async () => {
      if (!window.BarcodeDetector) { setCamera("unsupported"); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!video.current || stopped) return;
        video.current.srcObject = stream; await video.current.play();
        const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        const tick = async () => {
          if (stopped || !video.current) return;
          try { const codes = await detector.detect(video.current); if (codes[0]?.rawValue) await submit(codes[0].rawValue); } catch { /* frame not ready */ }
          raf = window.setTimeout(tick, 250) as unknown as number;
        };
        tick();
      } catch { setCamera("denied"); }
    })();
    return () => { stopped = true; clearTimeout(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, [camera, submit]);

  const ok = result?.accepted;
  return (
    <div className="min-h-[100dvh] bg-navy text-white">
      <div className="mx-auto max-w-lg px-4 py-5">
        <div className="flex items-center justify-between gap-3">
          <Link href="/scan" className="text-sm font-bold text-apricot">← Events</Link>
          <span className="text-sm text-white/70">Admitted this session: <strong className="text-white">{count}</strong></span>
        </div>
        <h1 className="mt-3 text-xl font-extrabold">{title}{demo && <span className="ml-2 rounded bg-white/15 px-1.5 text-xs">SAMPLE</span>}</h1>
        {gates.length > 0 && (
          <label className="mt-3 block text-sm">Gate{" "}
            <select value={gate} onChange={(e) => setGate(e.target.value)} className="ml-2 rounded-lg bg-white/10 px-2 py-1.5 text-white">{gates.map((g) => <option key={g.id} value={g.id} className="text-navy">{g.name}</option>)}</select>
          </label>
        )}

        <div aria-live="assertive" className={cn("mt-5 grid min-h-36 place-items-center rounded-2xl p-5 text-center transition-colors",
          !result ? "bg-white/10" : ok ? "bg-success" : result.reason === "already_checked_in" ? "bg-warning" : "bg-error")}>
          {!result ? <p className="text-white/80">{busy ? "Checking…" : "Scan a ticket QR code"}</p> : (
            <div>
              <p className="text-3xl font-black">{ok ? "✓ " : "✕ "}{reasons[result.reason] ?? result.reason.replace(/_/g, " ")}</p>
              {result.holder && <p className="mt-2 text-lg font-bold">{result.holder}{result.ticket_type ? ` · ${result.ticket_type}` : ""}</p>}
              {result.reason === "already_checked_in" && result.first_scan_at && <p className="mt-1 text-sm">First scanned {new Date(result.first_scan_at).toLocaleTimeString()}{result.first_scan_gate ? ` at ${result.first_scan_gate}` : ""}</p>}
            </div>
          )}
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl bg-black">
          {camera === "on" ? <video ref={video} playsInline muted className="aspect-square w-full object-cover" /> : (
            <div className="grid aspect-[4/3] place-items-center p-6 text-center">
              {camera === "unsupported" && <p className="mb-3 text-sm text-white/80">This browser can't read QR codes from the camera. Use Chrome on Android, or type / look up tickets below.</p>}
              {camera === "denied" && <p className="mb-3 text-sm text-white/80">Camera permission was denied. Allow camera access in your browser settings.</p>}
              <button type="button" onClick={() => setCamera("on")} className="rounded-xl bg-apricot px-5 py-3 font-extrabold uppercase text-navy">Start camera</button>
            </div>
          )}
        </div>
        {camera === "on" && <button type="button" onClick={() => setCamera("off")} className="mt-2 text-sm text-white/70 underline">Stop camera</button>}

        <form className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) { last.current.token = ""; submit(manual.trim()); setManual(""); } }}>
          <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Paste or type a ticket code" aria-label="Ticket code" className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2.5 text-navy" />
          <button className="rounded-xl bg-white/15 px-4 font-bold">Check</button>
        </form>

        <form className="mt-4 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const r = await call({ action: "lookup", q }); setFound(r.results ?? []); }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find by name, email or order ref" aria-label="Find ticket holder" className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2.5 text-navy" />
          <button className="rounded-xl bg-white/15 px-4 font-bold">Find</button>
        </form>
        {found.length > 0 && (
          <ul className="mt-3 divide-y divide-white/10 rounded-xl bg-white/5">
            {found.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                <span><strong>{t.holder_name}</strong><br /><span className="text-white/70">{t.type_name} · {t.reference}</span></span>
                {t.status === "valid" ? (
                  <button type="button" className="rounded-lg bg-apricot px-3 py-1.5 font-bold text-navy" onClick={async () => { const r = await call({ action: "manual", ticket: t.id }); setResult(r); if (r.accepted) setCount((n) => n + 1); setFound([]); setQ(""); }}>Admit</button>
                ) : <span className="text-white/70">{t.status.replace(/_/g, " ")}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
