import { describe, expect, it, beforeAll } from "vitest";
import { base32Decode, base32Encode, hotp, newSecret, totpAt, verifyTotp } from "../src/lib/totp";
import { decryptSecret, encryptSecret, newRecoveryCodes } from "../src/lib/twofactor";

// RFC 4226 appendix D: secret "12345678901234567890", 6 digits
describe("HOTP / TOTP", () => {
  const secret = base32Encode(Buffer.from("12345678901234567890"));
  it("matches the RFC 4226 test vectors", () => {
    const want = ["755224", "287082", "359152", "969429", "338314", "254676", "287922", "162583", "399871", "520489"];
    want.forEach((w, i) => expect(hotp(secret, i)).toBe(w));
  });
  it("matches RFC 6238 SHA-1 vectors (last 6 digits of the 8-digit values)", () => {
    // T=59 -> 94287082, T=1111111109 -> 07081804, T=2000000000 -> 69279037
    expect(totpAt(secret, 59_000)).toBe("287082");
    expect(totpAt(secret, 1111111109_000)).toBe("081804");
    expect(totpAt(secret, 2000000000_000)).toBe("279037");
  });
  it("base32 round-trips", () => { const b = Buffer.from([1, 2, 3, 250, 251, 252, 0, 9]); expect(base32Decode(base32Encode(b))).toEqual(b); });
  it("accepts one step of clock drift and returns the step; rejects junk and distant codes", () => {
    const s = newSecret(), now = 1_700_000_000_000;
    const code = totpAt(s, now);
    expect(verifyTotp(s, code, now)).toBe(Math.floor(now / 30000));
    expect(verifyTotp(s, code, now + 30_000)).not.toBeNull();
    expect(verifyTotp(s, code, now + 120_000)).toBeNull();
    expect(verifyTotp(s, "12345", now)).toBeNull();
    expect(verifyTotp(s, "abcdef", now)).toBeNull();
  });
});
describe("2FA secrets and recovery codes", () => {
  beforeAll(() => { process.env.AUTH_SECRET = "test-secret"; });
  it("encrypts and decrypts, and tampering fails", () => {
    const blob = encryptSecret("JBSWY3DPEHPK3PXP");
    expect(blob).not.toContain("JBSWY3DP");
    expect(decryptSecret(blob)).toBe("JBSWY3DPEHPK3PXP");
    const parts = blob.split("."); parts[3] = Buffer.from("x" + Buffer.from(parts[3], "base64url").toString("latin1").slice(1), "latin1").toString("base64url");
    expect(() => decryptSecret(parts.join("."))).toThrow();
  });
  it("makes ten distinct recovery codes with matching hashes", () => {
    const { codes, hashes } = newRecoveryCodes();
    expect(new Set(codes).size).toBe(10); expect(hashes).toHaveLength(10);
    expect(codes[0]).toMatch(/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  });
});
