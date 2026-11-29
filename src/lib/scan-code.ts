/**
 * The QR on a ticket holds the ticket's web address, for example https://your-site/ticket/HH1.HH-AB12-CD34.xxxxxxxxxxxx,
 * so an ordinary phone camera opens the ticket page. Gate scanners read the same QR and get that address back; this pulls the signed
 * code (HH1.…) out of it. Plain codes and typed references pass through unchanged. Pure, so the browser and the server can both use it.
 */
export function codeFromScan(raw: string): string {
  const t = String(raw || "").trim();
  if (!/^https?:\/\//i.test(t)) return t;
  try { const m = new URL(t).pathname.match(/\/ticket\/([^/]+)/); return m ? decodeURIComponent(m[1]) : t; } catch { return t; }
}
