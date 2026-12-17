import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify, type KeyObject } from "node:crypto";

/**
 * Secure QR credentials (masterplan D3): payload {ticket_id, event_id, credential_version,
 * issued_at} signed with Ed25519, key id included for rotation, base64url-encoded.
 * No personal data in the QR. The private key lives only server-side.
 */

export type CredentialPayload = { t: string; e: string; v: number; i: number; k: string };

const b64u = (b: Buffer) => b.toString("base64url");
const unb64u = (s: string) => Buffer.from(s, "base64url");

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

/** Encodes as "AA1.<payload>.<signature>" (version prefix lets the format evolve). */
export function issueCredential(key: SigningKey, ticketId: string, eventId: string, version: number, issuedAt = Date.now()): string {
  const payload: CredentialPayload = { t: ticketId, e: eventId, v: version, i: Math.floor(issuedAt / 1000), k: key.keyId };
  const body = b64u(Buffer.from(JSON.stringify(payload)));
  const sig = sign(null, Buffer.from(body), key.privateKey);
  return `AA1.${body}.${b64u(sig)}`;
}

export type VerifyResult = { ok: true; payload: CredentialPayload } | { ok: false; reason: "malformed" | "unknown_key" | "bad_signature" };

export function verifyCredential(token: string, publicKeys: Record<string, KeyObject>): VerifyResult {
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts[0] !== "AA1") return { ok: false, reason: "malformed" };
  let payload: CredentialPayload;
  try {
    payload = JSON.parse(unb64u(parts[1]!).toString("utf8"));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (typeof payload?.t !== "string" || typeof payload?.e !== "string" || typeof payload?.v !== "number") return { ok: false, reason: "malformed" };
  const key = publicKeys[payload.k];
  if (!key) return { ok: false, reason: "unknown_key" };
  const ok = verify(null, Buffer.from(parts[1]!), key, unb64u(parts[2]!));
  return ok ? { ok: true, payload } : { ok: false, reason: "bad_signature" };
}

/** Stored hash of the active credential (UNIQUE in the database). */
export const credentialHash = (token: string) => createHash("sha256").update(token).digest("hex");
