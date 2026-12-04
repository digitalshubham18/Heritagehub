import bcrypt from "bcryptjs";
import { appUrl } from "./app-url";
import crypto from "crypto";
import { EmailChange, PasswordReset, User } from "@/models";
// import { PasswordReset, User } from "@/models";
import { ApiError } from "./api";
import { sendEmail } from "./notify";

const APP_URL = () => appUrl();
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
export const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const RESET_MINUTES = 60;

/**
 * Emails a one-time reset link. Never says whether the address has an account (the caller always answers the same way).
 * Only the SHA-256 of the token is stored, so a database leak does not hand out working links.
 */
export async function requestPasswordReset(email: string) {
  const user: any = await User.findOne({ email }).select("name email active").lean();
  if (!user || !user.active) return false;
  await PasswordReset.deleteMany({ user: user._id, usedAt: { $exists: false } }); // only the newest link works
  const token = crypto.randomBytes(32).toString("base64url");
  await PasswordReset.create({ user: user._id, tokenHash: sha(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000) });
  const link = `${APP_URL()}/reset-password?token=${token}`;
  await sendEmail({
    to: user.email, subject: "Reset your HeritageHub password",
    html: `<p>Hello ${esc(user.name)},</p><p>Someone asked to reset the password for this account. If that was you, choose a new one within ${RESET_MINUTES} minutes:</p><p><a href="${link}">Reset my password</a></p><p>If it wasn't you, ignore this email. Your password stays the same.</p>`,
  });
  if (process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY) console.log(`[reset:dev] ${link}`);
  return true;
}

/** Sets a new password from a reset link. The link works once; every older session for the account ends. Two-step sign-in stays on. */
export async function completePasswordReset(token: string, newPassword: string) {
  const used = await PasswordReset.findOneAndUpdate({ tokenHash: sha(token), usedAt: { $exists: false }, expiresAt: { $gt: new Date() } }, { $set: { usedAt: new Date() } }, { new: true }).lean() as any;
  if (!used) throw new ApiError(400, "This reset link is invalid or has expired. Ask for a new one.");
  const u: any = await User.findOneAndUpdate({ _id: used.user, active: true }, { $set: { passwordHash: await bcrypt.hash(newPassword, 10) }, $inc: { sessionVersion: 1 } }, { new: true }).select("name email").lean();
  if (!u) throw new ApiError(400, "This account can't be reset. Contact support.");
  await sendEmail({ to: u.email, subject: "Your HeritageHub password was changed", html: `<p>Hello ${esc(u.name)},</p><p>Your password was just changed and you were signed out everywhere. If this wasn't you, reset it again straight away and contact support.</p>` });
  return u;
}

export const EMAIL_CHANGE_MINUTES = 60;
const maskEmail = (e: string) => e.replace(/^(.).*(@.*)$/, "$1***$2");

/** Step 1. Emails a confirmation link to the NEW address (proof they own it) and a heads-up to the OLD one. Nothing changes until the link is used.
 *  Answers the same whether or not the new address is already taken, so it cannot be used to find out who has an account. */
export async function requestEmailChange(me: any, newEmail: string) {
  const email = newEmail.trim().toLowerCase();
  if (email === me.email) throw new ApiError(400, "That is already your email address.");
  if (await User.exists({ email })) return;
  await EmailChange.deleteMany({ user: me._id, usedAt: { $exists: false } }); // only the newest link works
  const token = crypto.randomBytes(32).toString("base64url");
  await EmailChange.create({ user: me._id, newEmail: email, tokenHash: sha(token), expiresAt: new Date(Date.now() + EMAIL_CHANGE_MINUTES * 60_000) });
  const link = `${APP_URL()}/confirm-email?token=${token}`;
  await sendEmail({ to: email, subject: "Confirm your new HeritageHub email", html: `<p>Hello ${esc(me.name)},</p><p>Confirm that this is your new email address for HeritageHub. Open the link while signed in to your account, within ${EMAIL_CHANGE_MINUTES} minutes:</p><p><a href="${link}">Confirm my new email</a></p><p>If you didn't ask for this, ignore this email.</p>` });
  await sendEmail({ to: me.email, subject: "Email change requested on your HeritageHub account", html: `<p>Hello ${esc(me.name)},</p><p>Someone asked to change the email on your account to <b>${esc(maskEmail(email))}</b>. Nothing has changed yet. If this wasn't you, change your password now.</p>` });
  if (process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY) console.log(`[email-change:dev] ${link}`);
}

/** Step 2. The link works once, only for the account that asked, and only while that account is signed in. Every other session ends. */
export async function completeEmailChange(me: any, token: string) {
  const req: any = await EmailChange.findOneAndUpdate({ tokenHash: sha(token), user: me._id, usedAt: { $exists: false }, expiresAt: { $gt: new Date() } }, { $set: { usedAt: new Date() } }, { new: true }).lean();
  if (!req) throw new ApiError(400, "This link is invalid, has expired, or belongs to a different account. Request a new one.");
  let u: any;
  try { u = await User.findOneAndUpdate({ _id: me._id, active: true }, { $set: { email: req.newEmail }, $inc: { sessionVersion: 1 } }, { new: true }).lean(); }
  catch (e: any) { if (e?.code === 11000) throw new ApiError(409, "That email address is already in use. Request a change to a different one."); throw e; }
  if (!u) throw new ApiError(400, "This account can't be changed. Contact support.");
  await sendEmail({ to: me.email, subject: "Your HeritageHub email was changed", html: `<p>Hello ${esc(u.name)},</p><p>The email on your account was changed to <b>${esc(maskEmail(u.email))}</b> and you were signed out on other devices. If this wasn't you, contact support straight away.</p>` });
  return u;
}