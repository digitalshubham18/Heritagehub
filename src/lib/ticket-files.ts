import QRCode from "qrcode";
import { appUrl } from "./app-url";
import { ticketCode } from "./booking";
import { earlyMin, entryWindowText, lateMin } from "./entry-window";
import { guidelinesFor, isUnesco } from "./guidelines";
import { buildTicketPdf, type PdfPhoto } from "./ticket-pdf";
import { withPhotosAndCredits } from "./site-photos";
import { photoUrl, remotePhotoUrl } from "./images";
import { readFile } from "fs/promises";
import path from "path";
import { fmtDate, fmtTime, inr } from "./utils";

export const DEST_FIELDS = "name city state type slug images shortDescription significance guidelines hours";
export { appUrl };
/** Link that opens this exact ticket in the browser without signing in (the signed QR code is the key, like holding the ticket). */
export const publicTicketUrl = (ref: string) => `${appUrl()}/ticket/${encodeURIComponent(ticketCode(ref))}`;

/**
 * What the ticket's QR code holds: the ticket's web address. A phone camera that scans it opens the ticket page (the "Ticket verified" screen),
 * and the gate scanner reads the signed code out of the same address (see scan-code.ts). The address carries the signature, so it cannot be guessed.
 */
export const ticketQrValue = (ref: string) => publicTicketUrl(ref);
export const qrColors = { dark: "#173B2C", light: "#FFFFFF" };

/* ---------- a real photo of the site for the PDF ---------- */
/** Reads width, height and colour channels from a JPEG (baseline or progressive). Returns null for anything else, so we never embed a file the PDF cannot show. */
export function jpegInfo(b: Buffer): PdfPhoto | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { i += 2; continue; }
    const len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      const bits = b[i + 4], height = b.readUInt16BE(i + 5), width = b.readUInt16BE(i + 7), comps = b[i + 9];
      if (bits !== 8 || !width || !height || (comps !== 1 && comps !== 3)) return null; // 4-channel (CMYK) files are skipped
      return { data: b, width, height, components: comps as 1 | 3 };
    }
    i += 2 + len;
  }
  return null;
}
const photoCache = new Map<string, { at: number; photo: PdfPhoto | null }>();
async function fetchJpeg(url: string): Promise<PdfPhoto | null> {
  try {
    if (url.startsWith("/")) return jpegInfo(await readFile(path.join(process.cwd(), "public", url))); // our own downloaded copy
    const r = await fetch(url, { headers: { "User-Agent": `HeritageHub/1.0 (${process.env.PLATFORM_CONTACT_EMAIL || process.env.HERITAGE_CONTACT || "ticketing"})`, Accept: "image/jpeg" }, signal: AbortSignal.timeout(6000), cache: "no-store" });
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length < 1_500_000 ? jpegInfo(buf) : null;
  } catch { return null; }
}
/**
 * The real photo that is printed on the PDF ticket: our own copy first, then the site's verified directory photos, then the lead photo of its
 * Wikipedia article (the same order the ticket on screen uses). Results are kept 30 minutes. Returns null only if every source fails,
 * and then the PDF falls back to the drawn illustration.
 */
export async function ticketPhoto(dest: any): Promise<PdfPhoto | null> {
  const key = String(dest?.slug || dest?.name);
  const hit = photoCache.get(key);
  if (hit && Date.now() - hit.at < 30 * 60_000) return hit.photo;
  const urls: string[] = [];
  try {
    const { images } = await withPhotosAndCredits({ slug: dest.slug, images: dest.images || [] }, 5);
    for (const u of images.slice(0, 5)) for (const f of [photoUrl(u, 800), remotePhotoUrl(u, 800)]) if (f && !urls.includes(f)) urls.push(f);
  } catch { for (const u of (dest.images || []).slice(0, 3)) { const f = remotePhotoUrl(u, 800); if (f) urls.push(f); } }
  let photo: PdfPhoto | null = null;
  for (const u of urls) { photo = await fetchJpeg(u); if (photo) break; }
  if (!photo && dest?.name) {
    try {
      const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(String(dest.name).replace(/ /g, "_"))}`, { headers: { Accept: "application/json", "User-Agent": "HeritageHub/1.0" }, signal: AbortSignal.timeout(5000) });
      const j: any = r.ok ? await r.json() : null, u = j?.thumbnail?.source || j?.originalimage?.source;
      if (u) photo = await fetchJpeg(String(u).replace(/\/(\d+)px-/, "/800px-"));
    } catch { /* leave the illustration */ }
  }
  photoCache.set(key, { at: Date.now(), photo });
  return photo;
}

/** The ticket PDF: the ticket itself, then the booking summary and the site's guidelines. */
export async function ticketPdfFor(b: any, dest: any): Promise<Buffer> {
  const qr: any = QRCode.create(ticketQrValue(b.reference), { errorCorrectionLevel: "M" }), photo = await ticketPhoto(dest).catch(() => null);
  const visitors = b.quantity as number;
  return buildTicketPdf({
    name: dest.name, place: [dest.city, dest.state].filter(Boolean).join(", "), type: dest.type || "monument", unesco: isUnesco(dest),
    reference: b.reference, dateText: fmtDate(b.date), slotText: `${fmtTime(b.start)} to ${fmtTime(b.end)}`, startText: fmtTime(b.start),
    visitors, visitorsText: `${visitors} ${visitors === 1 ? "visitor" : "visitors"}`, windowText: entryWindowText(b.start, b.end),
    items: (b.items || []).map((i: any) => `${i.quantity} x ${i.name}`).join("; ") || `${visitors} ticket(s)`, totalText: inr(b.totalMinor),
    guidelines: guidelinesFor(dest), hours: dest.hours?.open ? `${fmtTime(dest.hours.open)} to ${fmtTime(dest.hours.close)}` : undefined,
    link: publicTicketUrl(b.reference), early: earlyMin(), late: lateMin(), photo: photo || undefined,
  }, { size: qr.modules.size, dark: (r: number, c: number) => !!qr.modules.get(r, c) });
}
