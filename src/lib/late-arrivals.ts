import { Booking, Destination } from "@/models";
import { appUrl } from "./app-url";
import { FREE_VISITOR_MOVES } from "./arrival";
import { entryWindow, lateMin } from "./entry-window";
import { normalizePhone, sendEmail, sendSms } from "./notify";
import { fmtTime, istParts, toHHMM, toMin } from "./utils";

const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const wrap = (title: string, body: string) => `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;color:#26261F"><h2 style="font-family:Georgia,serif;color:#1F4D3A">${title}</h2>${body}</div>`;

/**
 * What happens when a visitor does not arrive on time. Runs every 15 minutes (GET /api/cron/no-shows runs it right after the seats are given back).
 *  1. LATE_NUDGE_MINUTES (default 10) after the slot starts, if nobody has entered: a friendly message saying entry is still open until the end of the window,
 *     and that they can move to a later slot free (once) from their ticket.
 *  2. After the entry window closes: a message saying the seats were given to other visitors, what they can still do (ask the gate staff, book again, contact support).
 * Each message is sent once per booking. Walk-in counter sales are skipped (they are already at the gate).
 */
export async function handleLateArrivals() {
  const { date, minutes } = istParts(), grace = lateMin(), nudgeAfter = Number(process.env.LATE_NUDGE_MINUTES ?? 10), app = appUrl();
  const open: any[] = await Booking.find({ date, status: "confirmed", checkedInCount: { $not: { $gt: 0 } }, channel: { $ne: "counter" }, $or: [{ lateNudgeAt: { $exists: false } }, { missedNoticeAt: { $exists: false } }] }).limit(2000).lean();
  const names = new Map<string, string>();
  const nameOf = async (id: any) => { const k = String(id); if (!names.has(k)) names.set(k, ((await Destination.findById(id).select("name").lean()) as any)?.name || "the site"); return names.get(k)!; };
  let nudged = 0, missed = 0;
  for (const b of open) {
    const w = entryWindow(b.start, b.end), closed = minutes > w.to, late = minutes >= toMin(b.start) + nudgeAfter;
    const slot = `${fmtTime(b.start)} to ${fmtTime(b.end)}`, until = fmtTime(toHHMM(w.to));
    if (!closed && late && !b.lateNudgeAt) {
      const claim = await Booking.updateOne({ _id: b._id, lateNudgeAt: { $exists: false }, checkedInCount: { $not: { $gt: 0 } } }, { $set: { lateNudgeAt: new Date() }, $push: { history: { at: new Date(), event: "late_nudge", by: "system", note: `Not arrived ${nudgeAfter} min after slot start; reminder sent` } } });
      if (!claim.modifiedCount) continue;
      const name = await nameOf(b.destination), canMove = (b.slotChanges || 0) < FREE_VISITOR_MOVES, link = `${app}/dashboard/tickets`;
      const move = canMove ? `Running late or can't make it? Move to a later slot today, free, from your ticket: ${link}` : "If you cannot make it, please ask the gate staff for help.";
      if (b.contact?.phone && normalizePhone(b.contact.phone)) await sendSms(b.contact.phone, `HeritageHub: we are expecting you at ${name} (slot ${slot}). You can still enter until ${until}. ${move} Booking ${b.reference}.`).catch(() => false);
      if (b.contact?.email) await sendEmail({ to: b.contact.email, subject: `We are expecting you at ${name}`, html: wrap("Are you on your way?", `<p>Your slot at <b>${esc(name)}</b> (<b>${slot}</b>) has started and we have not seen you at the gate yet.</p><p><b>You can still enter until ${until}.</b> Keep your QR ticket and a valid photo ID ready.</p><p>${canMove ? `Running late or cannot make it? You can move to a later slot today, free, once: <a href="${link}">open my ticket</a>.` : "If you cannot make it, please ask the gate staff for help."}</p><p style="font-size:12px;color:#666">Booking ${esc(b.reference)}</p>`) }).catch(() => false);
      nudged++;
    } else if (closed && !b.missedNoticeAt) {
      const claim = await Booking.updateOne({ _id: b._id, missedNoticeAt: { $exists: false }, checkedInCount: { $not: { $gt: 0 } } }, { $set: { missedNoticeAt: new Date() }, $push: { history: { at: new Date(), event: "missed_notice", by: "system", note: "Entry window closed with nobody entered; visitor told" } } });
      if (!claim.modifiedCount) continue;
      const name = await nameOf(b.destination), link = `${app}/dashboard/support`;
      const released = !!b.seatsReleasedAt;
      const what = `${released ? "Your seats were given to other visitors. " : ""}Tickets are not refunded automatically, but the gate staff can still let you in today if there is room. You can also book another slot or day.`;
      if (b.contact?.phone && normalizePhone(b.contact.phone)) await sendSms(b.contact.phone, `HeritageHub: we missed you at ${name} (slot ${slot}). The entry window closed at ${until}. ${what} Need help? ${link}`).catch(() => false);
      if (b.contact?.email) await sendEmail({ to: b.contact.email, subject: `We missed you at ${name}`, html: wrap("We missed you today", `<p>Your slot at <b>${esc(name)}</b> (<b>${slot}</b>) is over and the entry window closed at <b>${until}</b>.</p><p>${esc(what)}</p><p><a href="${app}/destinations">Book another visit</a> &nbsp;|&nbsp; <a href="${link}">Contact support</a></p><p style="font-size:12px;color:#666">Booking ${esc(b.reference)}</p>`) }).catch(() => false);
      missed++;
    }
  }
  return { checked: open.length, nudged, missed, graceMinutes: grace };
}
