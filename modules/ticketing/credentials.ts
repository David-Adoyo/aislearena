import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify, type KeyObject } from "node:crypto";

/**
 * Secure QR credentials (masterplan D3): payload {ticket_id, event_id, credential_version,
 * issued_at} signed with Ed25519, key id included for rotation, base64url-encoded.
 * No personal data in the QR. The private key lives only server-side.
 */

import { aa2SignedBytes, encodeAA2, parseToken, type CredentialPayload } from "./token";

export type { CredentialPayload };

const b64u = (b: Buffer) => b.toString("base64url");

export type SigningKey = { keyId: string; privateKey: KeyObject; publicKey: KeyObject };

export function generateSigningKey(keyId = `k${Date.now().toString(36)}`): SigningKey & { privatePem: string; publicPem: string } {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  return {
    keyId,
    privateKey,
    publicKey,
    privatePem: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    publicPem: publicKey.export({ type: "spki", format: "pem" }).toString(),
  };
}

export function loadSigningKey(privatePem: string, keyId: string): SigningKey {
  const privateKey = createPrivateKey(privatePem);
  return { keyId, privateKey, publicKey: createPublicKey(privateKey) };
}

/**
 * Issues a ticket's code in the compact AA2 format. Ed25519 signatures are deterministic, so the
 * same ticket and version always give exactly the same code: showing it again never creates a
 * second valid code, and nobody without the private key can make one.
 */
export function issueCredential(key: SigningKey, ticketId: string, eventId: string, version: number, issuedAt = Date.now()): string {
  const payload: CredentialPayload = { t: ticketId, e: eventId, v: version, i: Math.floor(issuedAt / 1000), k: key.keyId };
  const signed = aa2SignedBytes(payload);
  return encodeAA2(signed, new Uint8Array(sign(null, signed, key.privateKey)));
}

/** The original format, still accepted at the gate (tickets shown before AA2 existed). */
export function issueCredentialAA1(key: SigningKey, ticketId: string, eventId: string, version: number, issuedAt = Date.now()): string {
  const payload: CredentialPayload = { t: ticketId, e: eventId, v: version, i: Math.floor(issuedAt / 1000), k: key.keyId };
  const body = b64u(Buffer.from(JSON.stringify(payload)));
  return `AA1.${body}.${b64u(sign(null, Buffer.from(body), key.privateKey))}`;
}

export type VerifyResult = { ok: true; payload: CredentialPayload } | { ok: false; reason: "malformed" | "unknown_key" | "bad_signature" };

export function verifyCredential(token: string, publicKeys: Record<string, KeyObject>): VerifyResult {
  const p = parseToken(token);
  if (!p) return { ok: false, reason: "malformed" };
  const key = publicKeys[p.payload.k];
  if (!key) return { ok: false, reason: "unknown_key" };
  const ok = p.signature.length === 64 && verify(null, p.signed, key, p.signature);
  return ok ? { ok: true, payload: p.payload } : { ok: false, reason: "bad_signature" };
}

/** Stored hash of the active credential (UNIQUE in the database). */
export const credentialHash = (token: string) => createHash("sha256").update(token).digest("hex");
