import crypto from "crypto";

/** RFC 6238 time-based one-time passwords (the codes shown by Google Authenticator, Microsoft Authenticator, Authy, 1Password and similar). No dependency: HMAC-SHA1, 30 s steps, 6 digits. */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(buf: Buffer) {
  let bits = 0, value = 0, out = "";
  for (const byte of buf) { value = (value << 8) | byte; bits += 8; while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
export function base32Decode(s: string) {
  let bits = 0, value = 0; const out: number[] = [];
  for (const ch of s.toUpperCase().replace(/[\s=-]/g, "")) {
    const i = B32.indexOf(ch); if (i < 0) throw new Error("Invalid base32");
    value = (value << 5) | i; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}
export const newSecret = () => base32Encode(crypto.randomBytes(20));

export function hotp(secret: string, counter: number, digits = 6) {
  const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac("sha1", base32Decode(secret)).update(b).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 10 ** digits).padStart(digits, "0");
}
export const stepOf = (ms = Date.now(), period = 30) => Math.floor(ms / 1000 / period);
export const totpAt = (secret: string, ms = Date.now()) => hotp(secret, stepOf(ms));

/** Returns the time step the code belongs to (so the caller can refuse a second use of it), or null when it is wrong. Accepts one step either side for clock drift. */
export function verifyTotp(secret: string, token: string, ms = Date.now(), window = 1): number | null {
  const t = String(token || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(t)) return null;
  const now = stepOf(ms);
  let found: number | null = null;
  for (let d = -window; d <= window; d++) { // no early exit: keeps timing flat
    const step = now + d;
    if (crypto.timingSafeEqual(Buffer.from(hotp(secret, step)), Buffer.from(t)) && found === null) found = step;
  }
  return found;
}
export const otpauthUri = (secret: string, account: string, issuer = "HeritageHub") =>
  `otpauth://totp/${encodeURIComponent(`${issuer}:${account}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
