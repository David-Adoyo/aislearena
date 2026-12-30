/**
 * Ticket code formats, shared by the server and the offline gate scanner (no Node-only APIs).
 *
 * AA1 (original): "AA1.<base64url JSON payload>.<base64url Ed25519 signature>", about 235 characters.
 * AA2 (compact):  "AA2:" + base32 of a fixed binary layout plus the signature, about 185 characters,
 *   all upper-case letters and digits so the QR code can use its denser alphanumeric mode.
 *   Layout: ticket id (16 bytes) | event id (16) | version (uint16) | issued-at seconds (uint32) |
 *   key-id length (1) | key id (ASCII) | signature (64). The signature covers every byte before it,
 *   prefixed with "AA2" so it can never be replayed as another format.
 *
 * Both formats carry the same facts and are signed with the same keys, so the scanner accepts
 * either; tickets issued before AA2 keep working.
 */

export type CredentialPayload = { t: string; e: string; v: number; i: number; k: string };
export type ParsedToken = { format: "AA1" | "AA2"; payload: CredentialPayload; signed: Uint8Array; signature: Uint8Array };

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const enc = new TextEncoder();
const dec = new TextDecoder();

export function base32(bytes: Uint8Array): string {
  let out = "", bits = 0, value = 0;
  for (const b of bytes) {
    value = (value << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

export function unbase32(s: string): Uint8Array | null {
  const out: number[] = [];
  let bits = 0, value = 0;
  for (const ch of s) {
    const i = B32.indexOf(ch);
    if (i < 0) return null;
    value = (value << 5) | i; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Uint8Array.from(out);
}

function b64uDecode(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

const uuidToBytes = (u: string) => Uint8Array.from((u.replace(/-/g, "").match(/../g) ?? []).map((h) => parseInt(h, 16)));
const bytesToUuid = (b: Uint8Array) => {
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The bytes an AA2 signature covers ("AA2" + the binary payload). */
export function aa2SignedBytes(p: CredentialPayload): Uint8Array {
  if (!UUID.test(p.t) || !UUID.test(p.e)) throw new Error("ticket and event ids must be UUIDs");
  const key = enc.encode(p.k);
  if (key.length === 0 || key.length > 40) throw new Error("bad key id");
  const out = new Uint8Array(3 + 16 + 16 + 2 + 4 + 1 + key.length);
  out.set(enc.encode("AA2"), 0);
  out.set(uuidToBytes(p.t), 3);
  out.set(uuidToBytes(p.e), 19);
  const dv = new DataView(out.buffer);
  dv.setUint16(35, p.v);
  dv.setUint32(37, p.i);
  out[41] = key.length;
  out.set(key, 42);
  return out;
}

/** Joins a signed AA2 payload and its 64-byte signature into the printable code. */
export function encodeAA2(signed: Uint8Array, signature: Uint8Array): string {
  const all = new Uint8Array(signed.length - 3 + signature.length);
  all.set(signed.subarray(3), 0);
  all.set(signature, signed.length - 3);
  return `AA2:${base32(all)}`;
}

/** Reads either format. Returns null for anything that isn't a well-formed Aisle & Arena code. */
export function parseToken(token: string): ParsedToken | null {
  const s = token.trim();
  if (s.startsWith("AA2:")) {
    const raw = unbase32(s.slice(4));
    if (!raw || raw.length < 16 + 16 + 2 + 4 + 1 + 1 + 64) return null;
    const keyLen = raw[38]!;
    if (raw.length !== 39 + keyLen + 64) return null;
    const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    const payload: CredentialPayload = {
      t: bytesToUuid(raw.subarray(0, 16)), e: bytesToUuid(raw.subarray(16, 32)),
      v: dv.getUint16(32), i: dv.getUint32(34), k: dec.decode(raw.subarray(39, 39 + keyLen)),
    };
    const signed = new Uint8Array(3 + 39 + keyLen);
    signed.set(enc.encode("AA2"), 0);
    signed.set(raw.subarray(0, 39 + keyLen), 3);
    return { format: "AA2", payload, signed, signature: raw.slice(39 + keyLen) };
  }
  const parts = s.split(".");
  if (parts.length !== 3 || parts[0] !== "AA1") return null;
  try {
    const payload = JSON.parse(dec.decode(b64uDecode(parts[1]!))) as CredentialPayload;
    if (typeof payload?.t !== "string" || typeof payload?.e !== "string" || typeof payload?.v !== "number") return null;
    return { format: "AA1", payload, signed: enc.encode(parts[1]!), signature: b64uDecode(parts[2]!) };
  } catch {
    return null;
  }
}
