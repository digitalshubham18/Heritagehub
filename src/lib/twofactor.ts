import crypto from "crypto";
import QRCode from "qrcode";
import { User } from "@/models";
import { ApiError } from "./api";
import { newSecret, otpauthUri, verifyTotp } from "./totp";

/** Secrets are encrypted at rest (AES-256-GCM). Set TWOFA_KEY to keep them readable if AUTH_SECRET is ever rotated; otherwise the key derives from AUTH_SECRET. */
const key = () => crypto.createHash("sha256").update(`hh-2fa:${process.env.TWOFA_KEY || process.env.AUTH_SECRET || "dev-secret-change-me"}`).digest();
export function encryptSecret(plain: string) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), ct.toString("base64url")].join(".");
}
export function decryptSecret(blob: string) {
  const [v, iv, tag, ct] = blob.split(".");
  if (v !== "v1") throw new Error("Unknown secret format");
  const d = crypto.createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url")); d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(ct, "base64url")), d.final()]).toString("utf8");
}

/** Two-step sign-in is required for platform admins and operator managers (they can refund and adjust points). On by default in production; set REQUIRE_MANAGER_2FA=true/false to override. */
export const managerTwoFactorRequired = () => (process.env.REQUIRE_MANAGER_2FA ? process.env.REQUIRE_MANAGER_2FA === "true" : process.env.NODE_ENV === "production");
export const isManagerRole = (role: string) => role === "admin" || role === "operator";
export const needsEnrollment = (u: any) => managerTwoFactorRequired() && isManagerRole(u.role) && !u.twoFactor?.enabled;

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const hashCode = (c: string) => crypto.createHash("sha256").update(c.toUpperCase().replace(/[^A-Z0-9]/g, "")).digest("hex");
export function newRecoveryCodes(n = 10) {
  const codes = Array.from({ length: n }, () => { const r = crypto.randomBytes(10); const s = Array.from(r).map((x) => ALPHABET[x % 32]).join(""); return `${s.slice(0, 5)}-${s.slice(5)}`; });
  return { codes, hashes: codes.map(hashCode) };
}

/** Starts enrolment: stores a pending secret (not active until a code from the app proves it works). */
export async function beginEnrollment(user: any) {
  const u: any = await User.findById(user._id).select("twoFactor.enabled");
  if (u.twoFactor?.enabled) throw new ApiError(409, "Two-step sign-in is already on. Turn it off first to set up a new device.");
  const secret = newSecret();
  await User.updateOne({ _id: user._id }, { $set: { "twoFactor.pendingSecretEnc": encryptSecret(secret) } });
  const uri = otpauthUri(secret, user.email);
  return { secret, uri, qr: await QRCode.toDataURL(uri, { margin: 1, width: 240, errorCorrectionLevel: "M" }) };
}
export async function finishEnrollment(user: any, code: string) {
  const u: any = await User.findById(user._id).select("+twoFactor.pendingSecretEnc twoFactor.enabled");
  if (u.twoFactor?.enabled) throw new ApiError(409, "Two-step sign-in is already on.");
  if (!u.twoFactor?.pendingSecretEnc) throw new ApiError(400, "Start the setup first to get a QR code.");
  const step = verifyTotp(decryptSecret(u.twoFactor.pendingSecretEnc), code);
  if (step == null) throw new ApiError(400, "That code isn't right. Check the time on your phone and try the newest code.");
  const { codes, hashes } = newRecoveryCodes();
  await User.updateOne({ _id: user._id }, { $set: { "twoFactor.enabled": true, "twoFactor.enabledAt": new Date(), "twoFactor.lastStep": step, "twoFactor.secretEnc": u.twoFactor.pendingSecretEnc, "twoFactor.recoveryHashes": hashes }, $unset: { "twoFactor.pendingSecretEnc": "" } });
  return codes;
}

/** Checks a 6-digit app code (each code works once) or a recovery code (each works once). Returns whether it was accepted. */
export async function checkSecondFactor(userId: any, input: string): Promise<boolean> {
  const u: any = await User.findById(userId).select("+twoFactor.secretEnc +twoFactor.recoveryHashes twoFactor.enabled");
  if (!u?.twoFactor?.enabled || !u.twoFactor.secretEnc) return false;
  const c = String(input || "").trim();
  if (/^\d{3}\s?\d{3}$/.test(c)) {
    const step = verifyTotp(decryptSecret(u.twoFactor.secretEnc), c);
    if (step == null) return false;
    return (await User.updateOne({ _id: u._id, "twoFactor.lastStep": { $lt: step } }, { $set: { "twoFactor.lastStep": step } })).modifiedCount === 1;
  }
  if (c.replace(/[^A-Za-z0-9]/g, "").length !== 10) return false;
  const h = hashCode(c);
  return (await User.updateOne({ _id: u._id, "twoFactor.recoveryHashes": h }, { $pull: { "twoFactor.recoveryHashes": h } })).modifiedCount === 1;
}
export async function regenerateRecovery(userId: any) {
  const { codes, hashes } = newRecoveryCodes();
  await User.updateOne({ _id: userId }, { $set: { "twoFactor.recoveryHashes": hashes } });
  return codes;
}
export const disableTwoFactor = (userId: any) => User.updateOne({ _id: userId }, { $set: { "twoFactor.enabled": false, "twoFactor.lastStep": 0 }, $unset: { "twoFactor.secretEnc": "", "twoFactor.pendingSecretEnc": "", "twoFactor.recoveryHashes": "", "twoFactor.enabledAt": "" } });
