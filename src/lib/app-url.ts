/**
 * The public address of this site, used in every link we put in emails, SMS, WhatsApp, QR codes and PDFs.
 *
 * Order: APP_URL (your real https:// address) -> the address Vercel gives the deployment -> http://localhost:3000.
 * "localhost" only exists on the computer running the site. A link like http://localhost:3000/ticket/... works on that laptop and
 * fails on every phone, which is why APP_URL must be your real public address in production.
 */
const strip = (s: string) => s.trim().replace(/\/+$/, "");
const withScheme = (s: string) => (/^https?:\/\//i.test(s) ? s : `https://${s}`);
export const isLocalAddress = (u: string) => /^(https?:\/\/)?(localhost|127\.|0\.0\.0\.0|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(u.trim());

export function appUrl(): string {
  const set = process.env.APP_URL?.trim();
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  // An explicit, non-local APP_URL always wins. A local one is replaced by the Vercel address when there is one (so a forgotten setting cannot break links).
  if (set && !isLocalAddress(set)) return strip(withScheme(set));
  if (vercel) return strip(withScheme(vercel));
  return strip(withScheme(set || "http://localhost:3000"));
}
let warned = false;
/** Logs once when links are being built with an address that phones cannot open. */
export function warnIfLocalAddress() {
  if (warned || process.env.NODE_ENV === "test") return;
  if (isLocalAddress(appUrl())) { warned = true; console.warn(`[links] Links in emails/QR codes use ${appUrl()}, which only opens on this computer. Set APP_URL to your public https:// address (see .env.local).`); }
}
