import { Booking, Destination } from "@/models";
import { appUrl } from "./app-url";
import { normalizePhone, sendWhatsApp } from "./notify";
import { entryWindowText } from "./entry-window";
import { fetchForecast } from "./weather";
import { googleDirections } from "./geo";
import { fmtDate, fmtTime, istParts, toMin } from "./utils";

export { DEFAULT_GUIDELINES } from "./guidelines";
import { guidelinesFor } from "./guidelines";
import { publicTicketUrl } from "./ticket-files";

/**
 * On the day of the visit, sends each visitor a WhatsApp message with their slot, entry window, the site's guidelines, a weather tip and directions.
 * It goes out once per booking, the first time this job runs on the visit day at or after VISIT_DAY_HOUR (default 7 am IST) and before the slot ends.
 * A booking is tried at most 3 times. Call GET /api/cron/visit-day every 15 minutes.
 */
export function visitDayText(o: { who: string; name: string; date: string; when: string; win: string; ref: string; qty: number; guides: string[]; tip?: string; map?: string; app?: string; ticket?: string }) {
  const ticket = o.ticket || (o.app ? `${o.app}/dashboard/tickets` : "");
  return [
    `*HeritageHub: your visit guide*`,
    `Hello ${o.who}, here is everything you need for *${o.name}* on ${fmtDate(o.date)}.`,
    ``,
    `*Your booking*`,
    `Slot: ${o.when}`,
    `${o.win}`,
    `Booking: ${o.ref} (${o.qty} visitor${o.qty === 1 ? "" : "s"})`,
    ticket ? `Your QR ticket: ${ticket}` : "",
    ``,
    `*Please remember*`,
    ...o.guides.map((g, i) => `${i + 1}. ${g}`),
    o.tip ? `\n*Weather*\n${o.tip}` : "",
    o.map ? `\n*Directions*\n${o.map}` : "",
    ``,
    `Enjoy your visit!`,
  ].filter((x, i, a) => x !== "" || (a[i - 1] !== "" && i > 0)).join("\n");
}
/** The message for one booking (used by the scheduled message, the "send me the guidelines" WhatsApp reply and the ticket page). */
export async function visitDayContent(b: any) {
  const d: any = await Destination.findById(b.destination).select("name slug type guidelines location shortDescription significance").lean();
  const f = d?.location ? await fetchForecast(d.location.lat, d.location.lng).catch(() => null) : null;
  const guides: string[] = guidelinesFor(d), tip = f?.days.find((x) => x.date === b.date)?.advice?.[0] || "", map = d?.location ? googleDirections(d.location, "driving") : "";
  const app = appUrl(), who = (b.contact?.name || "there").split(" ")[0], when = `${fmtTime(b.start)} to ${fmtTime(b.end)}`, win = entryWindowText(b.start, b.end);
  return { name: d?.name || "the site", guides, tip, map, who, when, win, ticket: publicTicketUrl(b.reference), text: visitDayText({ who, name: d?.name || "the site", date: b.date, when, win, ref: b.reference, qty: b.quantity, guides, tip, map, app, ticket: publicTicketUrl(b.reference) }) };
}

export async function sendVisitDayMessages() {
  if (!process.env.WHATSAPP_TEMPLATE && !process.env.TWILIO_WHATSAPP_FROM) return { checked: 0, sent: 0, failed: 0, note: "No WhatsApp template provider is set. Visitors can still get the guidelines free: the reminder carries a WhatsApp link and the ticket page has a share button." };
  const { date, minutes } = istParts(), from = Number(process.env.VISIT_DAY_HOUR ?? 7) * 60;
  if (minutes < from) return { checked: 0, sent: 0, failed: 0, note: `Waiting for ${process.env.VISIT_DAY_HOUR ?? 7}:00` };
  const list: any[] = await Booking.find({ date, status: "confirmed", visitDayMessageAt: { $exists: false }, visitDayTries: { $lt: 3 }, checkedInCount: { $not: { $gt: 0 } }, channel: { $ne: "counter" } }).limit(500).lean();
  let sent = 0, failed = 0;
  for (const b of list) {
    if (minutes >= toMin(b.end) || !normalizePhone(b.contact?.phone)) continue;
    const claim = await Booking.updateOne({ _id: b._id, visitDayMessageAt: { $exists: false } }, { $inc: { visitDayTries: 1 } });
    if (!claim.modifiedCount) continue;
    const c = await visitDayContent(b);
    const ok = await sendWhatsApp(b.contact.phone, { vars: [c.who, c.name, c.when, c.win, b.reference, c.guides.slice(0, 6).join(" | ") + (c.tip ? ` | Weather: ${c.tip}` : ""), c.map || appUrl()], text: c.text }).catch(() => false);
    if (ok) { await Booking.updateOne({ _id: b._id }, { $set: { visitDayMessageAt: new Date() }, $push: { history: { at: new Date(), event: "visit_day_whatsapp", by: "system", note: "WhatsApp guidelines sent" } } }); sent++; } else failed++;
  }
  return { checked: list.length, sent, failed };
}
