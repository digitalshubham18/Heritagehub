import { Booking, Destination, Review } from "@/models";
import { appUrl } from "./app-url";
import { sendEmail } from "./notify";
import { addDays, todayIST } from "./utils";

const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** The day after a visit, asks visitors who actually entered how it went (once per booking, never if they already reviewed that place). GET /api/cron/review-requests, once a day. */
export async function sendReviewRequests() {
  const yesterday = addDays(todayIST(), -1), app = appUrl();
  const list: any[] = await Booking.find({ date: yesterday, status: { $in: ["confirmed", "completed"] }, checkedInCount: { $gt: 0 }, reviewRequestedAt: { $exists: false }, channel: { $ne: "counter" } }).limit(1000).lean();
  const seen = new Set<string>(), names = new Map<string, string>();
  let sent = 0, skipped = 0;
  for (const b of list) {
    const k = `${b.user}:${b.destination}`;
    if (seen.has(k) || !b.contact?.email || (await Review.exists({ user: b.user, destination: b.destination }))) { skipped++; await Booking.updateOne({ _id: b._id }, { $set: { reviewRequestedAt: new Date() } }); continue; }
    seen.add(k);
    const claim = await Booking.updateOne({ _id: b._id, reviewRequestedAt: { $exists: false } }, { $set: { reviewRequestedAt: new Date() } });
    if (!claim.modifiedCount) continue;
    const dk = String(b.destination);
    if (!names.has(dk)) names.set(dk, ((await Destination.findById(b.destination).select("name").lean()) as any)?.name || "your visit");
    const name = names.get(dk)!;
    await sendEmail({ to: b.contact.email, subject: `How was ${name}?`, html: `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;color:#26261F"><h2 style="font-family:Georgia,serif;color:#1F4D3A">Thank you for visiting ${esc(name)}</h2><p>It takes under a minute to rate your visit. Your review helps other visitors choose their time.</p>${app ? `<p><a href="${app}/dashboard/reviews" style="background:#1F4D3A;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Write a review</a></p>` : ""}</div>` }).catch(() => false);
    sent++;
  }
  return { checked: list.length, sent, skipped };
}
