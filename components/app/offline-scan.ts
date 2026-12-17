"use client";

/**
 * Offline gate scanning (Stage 8b), browser side. The scanner keeps a signed pack of the
 * event's tickets, verifies each QR code's Ed25519 signature with WebCrypto, admits
 * locally and queues the scan. On sync the database decides; anything it rejects is
 * stored as a conflict for the organiser.
 */

export type PackTicket = { id: string; v: number; s: string; n: string; tt: string; st?: string | null };
export type Pack = { e: string; d: string; at: number; exp: number; tickets: PackTicket[] };
export type StoredPack = { pack: Pack; keys: Record<string, string> };
export type QueuedScan = { ticketId: string; version: number; deviceTime: string; deviceSeq: number; gateId: string | null };
export type OfflineResult = { accepted: boolean; reason: string; holder?: string; ticket_type?: string; seat?: string | null; offline: true };

const k = {
  pack: (e: string) => `aa_pack_${e}`,
  queue: (e: string) => `aa_queue_${e}`,
  admitted: (e: string) => `aa_admitted_${e}`,
  seq: (d: string) => `aa_seq_${d}`,
  device: (e: string) => `aa_device_${e}`,
};

const read = <T,>(key: string, fallback: T): T => {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
};
const write = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v));

const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64u = (s: string) => b64(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
const utf8 = (s: string) => new TextEncoder().encode(s);

const keyCache = new Map<string, CryptoKey>();
async function importKey(spkiB64: string) {
  const hit = keyCache.get(spkiB64);
  if (hit) return hit;
  const key = await crypto.subtle.importKey("spki", b64(spkiB64), { name: "Ed25519" }, false, ["verify"]);
  keyCache.set(spkiB64, key);
  return key;
}

/** True when this browser can verify Ed25519 signatures (needed for offline mode). */
export async function offlineSupported() {
  try {
    if (!crypto?.subtle) return false;
    // Importing a known-valid Ed25519 public key (RFC 8032 test vector 1) tells us whether the algorithm exists.
    const rfc8032 = "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a";
    const raw = Uint8Array.from(rfc8032.match(/../g)!, (h) => parseInt(h, 16));
    await crypto.subtle.importKey("raw", raw, { name: "Ed25519" }, false, ["verify"]);
    return true;
  } catch { return false; }
}

export const deviceFor = (eventId: string) => read<string | null>(k.device(eventId), null);
export const storedPack = (eventId: string) => read<StoredPack | null>(k.pack(eventId), null);
export const queued = (eventId: string) => read<QueuedScan[]>(k.queue(eventId), []);

/** Download, verify and store the pack. Throws with a user-facing message on failure. */
export async function downloadPack(eventId: string, label: string): Promise<StoredPack> {
  const device = deviceFor(eventId);
  const r = await fetch(`/api/scan/offline-pack?event=${eventId}&label=${encodeURIComponent(label)}${device ? `&device=${device}` : ""}`, { cache: "no-store" });
  if (!r.ok) throw new Error(r.status === 403 ? "You're not gate staff for this event." : "Couldn't download the offline list.");
  const j = (await r.json()) as { device: string; body: string; signature: string; keyId: string; publicKeys: Record<string, string> };
  const keySpki = j.publicKeys[j.keyId];
  if (!keySpki || !(await crypto.subtle.verify({ name: "Ed25519" }, await importKey(keySpki), b64u(j.signature), utf8(j.body)))) {
    throw new Error("The offline list failed its security check.");
  }
  const pack = JSON.parse(j.body) as Pack;
  if (pack.e !== eventId) throw new Error("The offline list is for a different event.");
  const stored = { pack, keys: j.publicKeys };
  write(k.pack(eventId), stored);
  write(k.device(eventId), j.device);
  return stored;
}

export function wipeOffline(eventId: string) {
  localStorage.removeItem(k.pack(eventId));
  localStorage.removeItem(k.admitted(eventId));
}

function nextSeq(device: string) {
  const n = read<number>(k.seq(device), 0) + 1;
  write(k.seq(device), n);
  return n;
}

function admit(eventId: string, t: PackTicket, gateId: string | null): OfflineResult {
  const device = deviceFor(eventId)!;
  const q = queued(eventId);
  q.push({ ticketId: t.id, version: t.v, deviceTime: new Date().toISOString(), deviceSeq: nextSeq(device), gateId });
  write(k.queue(eventId), q);
  write(k.admitted(eventId), [...read<string[]>(k.admitted(eventId), []), t.id]);
  return { accepted: true, reason: "accepted", holder: t.n, ticket_type: t.tt, seat: t.st ?? null, offline: true };
}

function judge(eventId: string, t: PackTicket | undefined, version: number, gateId: string | null): OfflineResult {
  if (!t) return { accepted: false, reason: "not_in_offline_list", offline: true };
  const base = { holder: t.n, ticket_type: t.tt, seat: t.st ?? null, offline: true as const };
  if (t.s === "superseded" || t.v !== version) return { accepted: false, reason: "superseded", ...base };
  if (t.s === "revoked" || t.s === "refunded") return { accepted: false, reason: t.s, ...base };
  if (t.s === "checked_in" || read<string[]>(k.admitted(eventId), []).includes(t.id)) return { accepted: false, reason: "already_checked_in", ...base };
  return admit(eventId, t, gateId);
}

/** Check a scanned QR code against the stored pack. */
export async function scanOffline(eventId: string, token: string, gateId: string | null): Promise<OfflineResult> {
  const stored = storedPack(eventId);
  if (!stored) return { accepted: false, reason: "no_offline_list", offline: true };
  if (Date.now() > stored.pack.exp) return { accepted: false, reason: "offline_list_expired", offline: true };
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts[0] !== "AA1") return { accepted: false, reason: "unreadable", offline: true };
  let p: { t: string; e: string; v: number; k: string };
  try { p = JSON.parse(new TextDecoder().decode(b64u(parts[1]!))); } catch { return { accepted: false, reason: "unreadable", offline: true }; }
  const spki = stored.keys[p.k];
  if (!spki) return { accepted: false, reason: "forged", offline: true };
  const ok = await crypto.subtle.verify({ name: "Ed25519" }, await importKey(spki), b64u(parts[2]!), utf8(parts[1]!)).catch(() => false);
  if (!ok) return { accepted: false, reason: "forged", offline: true };
  if (p.e !== eventId) return { accepted: false, reason: "wrong_event", offline: true };
  return judge(eventId, stored.pack.tickets.find((x) => x.id === p.t), p.v, gateId);
}

/** Manual lookup against the stored pack (by holder name). */
export function lookupOffline(eventId: string, q: string) {
  const stored = storedPack(eventId);
  if (!stored) return [];
  const needle = q.trim().toLowerCase();
  const admitted = new Set(read<string[]>(k.admitted(eventId), []));
  return stored.pack.tickets
    .filter((t) => (t.s === "valid" || t.s === "checked_in") && t.n.toLowerCase().includes(needle))
    .slice(0, 20)
    .map((t) => ({ id: t.id, holder_name: t.n, type_name: t.tt, reference: "offline list", status: t.s === "checked_in" || admitted.has(t.id) ? "checked_in" : "valid" }));
}

export function admitOffline(eventId: string, ticketId: string, gateId: string | null): OfflineResult {
  const stored = storedPack(eventId);
  if (!stored) return { accepted: false, reason: "no_offline_list", offline: true };
  const t = stored.pack.tickets.find((x) => x.id === ticketId);
  return judge(eventId, t, t?.v ?? -1, gateId);
}

/** Upload queued scans; removes only what the server acknowledged. */
export async function syncQueue(eventId: string) {
  const q = queued(eventId);
  const device = deviceFor(eventId);
  if (!q.length || !device) return { accepted: 0, conflicts: 0, alreadySynced: 0, pending: q.length };
  const r = await fetch("/api/scan/sync", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event: eventId, device, scans: q }) });
  if (!r.ok) throw new Error(r.status === 403 ? "This device is no longer allowed to sync." : "Sync failed — your scans are still saved on this device.");
  const j = (await r.json()) as { accepted: number; conflicts: number; alreadySynced: number; results: { seq: number }[] };
  const done = new Set(j.results.map((x) => x.seq));
  const left = queued(eventId).filter((s) => !done.has(s.deviceSeq));
  write(k.queue(eventId), left);
  return { accepted: j.accepted, conflicts: j.conflicts, alreadySynced: j.alreadySynced, pending: left.length };
}
