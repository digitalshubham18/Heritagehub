import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { connectDB } from "./db";
import { Destination, Operator, User } from "@/models";
import { ApiError } from "./api";
import { needsEnrollment } from "./twofactor";

export const COOKIE = "hh_session";
export type Role = "tourist" | "staff" | "admin" | "operator" | "guide";

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET is required in production");
  return new TextEncoder().encode(s || "dev-secret-change-me");
}

type Authed = { _id: any; role: string; name: string; sessionVersion?: number };

/** Id of the user in this browser's shared cookie session, or null. */
async function cookieUid(): Promise<string | null> {
  const t = cookies().get(COOKIE)?.value;
  if (!t) return null;
  try { const { payload } = await jwtVerify(t, secret()); return payload.purpose || !payload.role ? null : String(payload.sub); } catch { return null; }
}

/**
 * Signs a user in. Normally that is the shared cookie. But when this browser's cookie already belongs to a DIFFERENT person, replacing it would sign
 * that person out of every other tab, so this tab gets its own token instead (returned as tabToken, kept by the page in sessionStorage). The result is
 * merged into the JSON response: tabToken is a string for a tab token, or null meaning "use the shared cookie account".
 */
export async function createSession(user: Authed): Promise<{ tabToken: string | null }> {
  const uid = String(user._id), existing = await cookieUid();
  if (existing && existing !== uid) return { tabToken: await issueToken(user, "12h") };
  const token = await new SignJWT({ role: user.role, name: user.name, sv: user.sessionVersion || 0 })
    .setProtectedHeader({ alg: "HS256" }).setSubject(uid).setIssuedAt().setExpirationTime("7d").sign(secret());
  cookies().set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
  return { tabToken: null };
}
/** Signs out. A tab that uses its own token has nothing on the server to end (the page forgets the token); otherwise the shared cookie is removed. */
export const destroySession = () => { if (!headers().get("authorization")?.startsWith("Bearer ")) cookies().delete(COOKIE); };

/** Long-lived bearer token for the mobile app (same signing key and claims as the cookie session). */
export async function issueToken(user: Authed, ttl = "30d") {
  return new SignJWT({ role: user.role, name: user.name, sv: user.sessionVersion || 0 }).setProtectedHeader({ alg: "HS256" }).setSubject(String(user._id)).setIssuedAt().setExpirationTime(ttl).sign(secret());
}

export async function getSession() {
  // A tab's own token (or the mobile app's) wins over the shared cookie. If a token is sent, only that token counts: a tab signed out on purpose stays signed out.
  const h = headers().get("authorization");
  const t = h?.startsWith("Bearer ") ? h.slice(7) : cookies().get(COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, secret());
    if (payload.purpose || !payload.role) return null; // a two-step challenge token is never a session
    return { uid: payload.sub as string, role: payload.role as Role, sv: Number(payload.sv || 0) };
  } catch { return null; }
}

/** Short-lived proof that the password step passed; exchanged for a session at /api/auth/2fa/verify once the second step passes. */
export async function issueChallenge(user: { _id: any }) {
  return new SignJWT({ purpose: "2fa" }).setProtectedHeader({ alg: "HS256" }).setSubject(String(user._id)).setIssuedAt().setExpirationTime("5m").sign(secret());
}
export async function readChallenge(token: string): Promise<string> {
  try { const { payload } = await jwtVerify(token, secret()); if (payload.purpose === "2fa" && payload.sub) return payload.sub; } catch { /* fall through */ }
  throw new ApiError(401, "Your sign-in took too long. Please enter your password again.");
}

/** Loads the user fresh from the DB so role changes / deactivation take effect immediately. */
export async function currentUser(): Promise<any> {
  const s = await getSession();
  if (!s) return null;
  await connectDB();
  const u = (await User.findById(s.uid).lean()) as any;
  if (!u || !u.active) return null;
  if ((u.sessionVersion || 0) !== s.sv) return null; // password was changed or reset: older sessions end
  if (needsEnrollment(u)) u.mustEnrollTwoFactor = true;
  if (u.role === "operator") {
    // Operator managers act on exactly the destinations of their operator; the existing access checks then work unchanged.
    const op: any = u.operator ? await Operator.findById(u.operator).lean() : null;
    if (!op || !op.active) return null;
    u.assignedDestinations = (await Destination.find({ operator: u.operator }).select("_id").lean()).map((d: any) => d._id);
  }
  return u;
}

export async function requireUser(roles?: Role[], opts: { allowUnenrolled?: boolean } = {}) {
  const u = await currentUser();
  if (!u) throw new ApiError(401, "Please sign in to continue");
  if (roles && !roles.includes(u.role)) throw new ApiError(403, "You don't have permission to do that");
  if (u.mustEnrollTwoFactor && !opts.allowUnenrolled) throw new ApiError(403, "Set up two-step sign-in (Account > Security) before using manager tools.");
  return u;
}

/** Admins see everything; staff and operator managers only their assigned destinations. */
export function canAccessDestination(user: any, destinationId: any) {
  if (user.role === "admin") return true;
  return (user.role === "staff" || user.role === "operator") && (user.assignedDestinations || []).some((d: any) => String(d) === String(destinationId));
}
export const isManager = (u: any) => u.role === "admin" || u.role === "operator";
/** null = unrestricted (platform admin); otherwise the destination ids an operator manager may touch. */
export const scopeIds = (u: any): string[] | null => (u.role === "operator" ? (u.assignedDestinations || []).map(String) : null);
/** Short-lived signed tokens for a single purpose (used for the Google sign-in hand-over). */
export const signPurpose = (purpose: string, sub: string, ttl: string, claims: Record<string, unknown> = {}) =>
  new SignJWT({ ...claims, purpose }).setProtectedHeader({ alg: "HS256" }).setSubject(sub).setIssuedAt().setExpirationTime(ttl).sign(secret());
export async function readPurpose(token: string, purpose: string): Promise<any | null> {
  try { const { payload } = await jwtVerify(token, secret()); return payload.purpose === purpose ? payload : null; } catch { return null; }
}