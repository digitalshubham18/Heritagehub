import crypto from "crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { appUrl } from "./app-url";
const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const b64 = (b: Buffer) => b.toString("base64url");
export const googleConfigured = () => !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;
export const redirectUri = () => `${appUrl()}/api/auth/google/callback`;export const rand = () => b64(crypto.randomBytes(24));
export const newPkce = () => { const verifier = b64(crypto.randomBytes(32)); return { verifier, challenge: b64(crypto.createHash("sha256").update(verifier).digest()) }; };
/** Only same-site paths, so the sign-in cannot be used to bounce someone to another website. */
export const safeNext = (n?: string | null) => (n && /^\/(?!\/)[\w\-./?=&%]*$/.test(n) ? n : "");

export const authUrl = (state: string, nonce: string, challenge: string) =>
  "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri(), response_type: "code", scope: "openid email profile",
    state, nonce, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account",
  }).toString();

/** Swaps the code for Google's signed ID token and checks it (signature, issuer, audience, nonce, verified email). Returns null on any problem. */
export async function googleProfile(code: string, verifier: string, nonce: string) {
  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: redirectUri(), grant_type: "authorization_code", code_verifier: verifier }),
    });
    if (!res.ok) return null;
    const { id_token } = await res.json();
    const { payload } = await jwtVerify(id_token, JWKS, { issuer: ["https://accounts.google.com", "accounts.google.com"], audience: process.env.GOOGLE_CLIENT_ID! });
    if (payload.nonce !== nonce || payload.email_verified !== true || !payload.email || !payload.sub) return null;
    return { sub: String(payload.sub), email: String(payload.email).toLowerCase(), name: String(payload.name || payload.email).slice(0, 100) };
  } catch { return null; }
}