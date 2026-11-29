import { Booking, Destination, Review } from "@/models";
import { appUrl, isLocalAddress } from "./app-url";
import { ticketCode } from "./booking";
import { normalizePhone, sendEmail, sendSms } from "./notify";
import { addDays, todayIST } from "./utils";

const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** The link in the message: opens a one-tap rating page on the visitor's phone (no sign-in). */
export const ratingLink = (ref: string) => `${appUrl()}/rate/${encodeURIComponent(ticketCode(ref))}`;

/**
 * Soon after a visitor has really been at the site (gate staff recorded their entry, and RATING_AFTER_MINUTES, default 90, have passed, or they were checked out),
 * sends one message asking for a rating, with a link that opens a phone-friendly rating page. Once per booking, never for someone who already rated that place,
 * and it also marks the booking so the old "next day" review e-mail does not repeat it. Runs from the 15-minute cron (GET /api/cron/no-shows runs it).
 */
export async function sendVisitRatingPrompts() {
  const after = Number(process.env.RATING_AFTER_MINUTES || 90), now = Date.now();
  const entered = new Date(now - after * 60000), left = new Date(now - 5 * 60000);
  const list: any[] = await Booking.find({
    status: { $in: ["confirmed", "completed"] }, checkedInCount: { $gt: 0 }, channel: { $ne: "counter" }, date: { $gte: addDays(todayIST(), -1) },
    ratingPromptAt: { $exists: false }, reviewRequestedAt: { $exists: false },
    $or: [{ checkedInAt: { $lte: entered } }, { checkedOutAt: { $lte: left } }],
  }).limit(500).lean();
  const seen = new Set<string>(), names = new Map<string, string>();
  let sent = 0, skipped = 0;
  for (const b of list) {
    const claim = await Booking.updateOne({ _id: b._id, ratingPromptAt: { $exists: false }, reviewRequestedAt: { $exists: false } }, { $set: { ratingPromptAt: new Date(), reviewRequestedAt: new Date() } });
    if (!claim.modifiedCount) continue;
    const k = `${b.user}:${b.destination}`;
    if (seen.has(k) || (await Review.exists({ user: b.user, destination: b.destination }))) { skipped++; continue; }
    seen.add(k);
    const dk = String(b.destination);
    if (!names.has(dk)) names.set(dk, ((await Destination.findById(b.destination).select("name").lean()) as any)?.name || "the site");
    const name = names.get(dk)!, link = ratingLink(b.reference);
    if (isLocalAddress(link)) console.warn("[rating] APP_URL is not a public address, so the rating link will not open on a phone");
    if (b.contact?.phone && normalizePhone(b.contact.phone)) await sendSms(b.contact.phone, `HeritageHub: thank you for visiting ${name}! Please rate your visit (30 seconds, from your phone): ${link}`).catch(() => false);
    if (b.contact?.email) await sendEmail({ to: b.contact.email, subject: `How was ${name}? Rate your visit`, html: `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;color:#26261F"><h2 style="font-family:Georgia,serif;color:#1F4D3A">Thank you for visiting ${esc(name)}</h2><p>We hope you enjoyed it. Please tell us how it went. It takes about 30 seconds and works right on your phone.</p><p><a href="${link}" style="display:inline-block;background:#1F4D3A;color:#fff;padding:14px 22px;border-radius:10px;text-decoration:none;font-size:16px">&#9733; Rate my visit</a></p><p style="font-size:12px;color:#666">Your rating helps other visitors choose the best time to go.</p></div>` }).catch(() => false);
    sent++;
  }
  return { checked: list.length, sent, skipped };
}
