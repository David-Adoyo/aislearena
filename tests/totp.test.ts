import { describe, expect, it } from "vitest";
import { base32Decode, base32Encode, decryptSecret, encryptSecret, hashRecoveryCode, hotp, newRecoveryCodes, newTotpSecret, otpauthUrl, verifyTotp } from "@/modules/auth/totp";

describe("TOTP (RFC 6238)", () => {
  // RFC 6238 Appendix B, SHA1 secret "12345678901234567890", 8 digits.
  const key = Buffer.from("12345678901234567890");
  const vectors: [number, string][] = [[59, "94287082"], [1111111109, "07081804"], [1111111111, "14050471"], [1234567890, "89005924"], [2000000000, "69279037"]];
  it.each(vectors)("matches the RFC test vector at T=%i", (t, code) => {
    expect(hotp(key, Math.floor(t / 30), 8)).toBe(code);
  });
  it("round-trips base32", () => {
    expect(base32Decode(base32Encode(key)).equals(key)).toBe(true);
    expect(base32Encode(key)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  });
  it("accepts ±1 step of drift and blocks replay", () => {
    const secret = newTotpSecret();
    const now = 1_700_000_000_000;
    const code = hotp(base32Decode(secret), Math.floor(now / 30000));
    const step = verifyTotp(secret, code, now);
    expect(step).not.toBeNull();
    expect(verifyTotp(secret, code, now + 30_000)).toBe(step); // next window still OK
    expect(verifyTotp(secret, code, now, step!)).toBeNull(); // replay rejected
    expect(verifyTotp(secret, code, now + 90_000)).toBeNull(); // too old
    expect(verifyTotp(secret, "12345", now)).toBeNull();
  });
  it("encrypts secrets at rest and detects tampering", () => {
    const enc = encryptSecret("JBSWY3DPEHPK3PXP", "app-secret-0123456789abcdef0123456789");
    expect(decryptSecret(enc, "app-secret-0123456789abcdef0123456789")).toBe("JBSWY3DPEHPK3PXP");
    expect(() => decryptSecret(enc, "another-secret-0123456789abcdef01234")).toThrow();
  });
  it("builds otpauth URLs and recovery codes", () => {
    expect(otpauthUrl("ABC", "ops@example.test")).toContain("otpauth://totp/Aisle%20%26%20Arena%3Aops%40example.test?secret=ABC");
    const codes = newRecoveryCodes();
    expect(new Set(codes).size).toBe(10);
    expect(codes[0]).toMatch(/^[A-Z2-7]{4}-[A-Z2-7]{4}$/);
    expect(hashRecoveryCode(codes[0]!.toLowerCase(), "s")).toBe(hashRecoveryCode(codes[0]!, "s"));
  });
});
