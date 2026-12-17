import "server-only";
import { createHash, createPrivateKey, createPublicKey, type KeyObject } from "node:crypto";
import type { SigningKey } from "@/modules/ticketing/credentials";
import { loadSigningKey } from "@/modules/ticketing/credentials";
import { sessionSecret } from "./auth";

/**
 * Ticket-signing key. Production requires TICKET_SIGNING_PRIVATE_KEY (PKCS#8 PEM) and
 * TICKET_SIGNING_KEY_ID from the secret store. Local/preview derive a deterministic
 * development key so tickets survive restarts; it is labelled "dev" in the key id.
 */
let cached: SigningKey | undefined;

export function signingKey(): SigningKey {
  if (cached) return cached;
  const pem = process.env.TICKET_SIGNING_PRIVATE_KEY;
  if (pem) {
    cached = loadSigningKey(pem.replace(/\\n/g, "\n"), process.env.TICKET_SIGNING_KEY_ID ?? "k1");
    return cached;
  }
  if (process.env.APP_ENVIRONMENT === "production") throw new Error("TICKET_SIGNING_PRIVATE_KEY is required in production");
  const seed = createHash("sha256").update(`${sessionSecret()}:ticket-signing`).digest();
  const der = Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), seed]);
  const privateKey = createPrivateKey({ key: der, format: "der", type: "pkcs8" });
  cached = { keyId: "dev1", privateKey, publicKey: createPublicKey(privateKey) };
  return cached;
}

/** Public keys by key id — previous keys stay listed during rotation (TICKET_SIGNING_PREVIOUS_PUBLIC_KEYS as JSON {kid: pem}). */
export function publicKeys(): Record<string, KeyObject> {
  const k = signingKey();
  const out: Record<string, KeyObject> = { [k.keyId]: k.publicKey };
  const prev = process.env.TICKET_SIGNING_PREVIOUS_PUBLIC_KEYS;
  if (prev) for (const [kid, p] of Object.entries(JSON.parse(prev) as Record<string, string>)) out[kid] = createPublicKey(p);
  return out;
}

export function publicKeysPem(): Record<string, string> {
  return Object.fromEntries(Object.entries(publicKeys()).map(([k, v]) => [k, v.export({ type: "spki", format: "pem" }).toString()]));
}
