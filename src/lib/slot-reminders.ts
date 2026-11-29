import { Booking, Destination } from "@/models";
import { appUrl } from "./app-url";
import { normalizePhone, sendEmail, sendSms, whatsappLink } from "./notify";
import { entryWindowText } from "./entry-window";
import { fmtTime, istParts, toMin } from "./utils";
import { fetchForecast } from "./weather";

const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/**
 * Reminds visitors whose slot starts in about SLOT_REMINDER_MINUTES (default 2 hours), with the entry window printed on it, so fewer people arrive at the wrong time.
 * Call it every 15 minutes (GET /api/cron/slot-reminders). Each booking is reminded once.
 */
export async function sendSlotReminders() {
  const lead = Number(process.env.SLOT_REMINDER_MINUTES || 120), { date, minutes } = istParts();
  const todays: any[] = await Booking.find({ date, status: "confirmed", arrivalReminderAt: { $exists: false }, checkedInCount: { $not: { $gt: 0 } }, channel: { $ne: "counter" } }).limit(500).lean();
  const due = todays.filter((b) => { const left = toMin(b.start) - minutes; return left > 0 && left <= lead; });
  let sent = 0, skipped = 0;
  const names = new Map<string, string>(), tips = new Map<string, string[]>();
  for (const b of due) {
    // claim first so two overlapping runs never remind the same booking twice
    const claim = await Booking.updateOne({ _id: b._id, arrivalReminderAt: { $exists: false } }, { $set: { arrivalReminderAt: new Date() } });
    if (!claim.modifiedCount) { skipped++; continue; }
    const key = String(b.destination);
    if (!names.has(key)) names.set(key, ((await Destination.findById(b.destination).select("name").lean()) as any)?.name || "your visit");
    if (!tips.has(key)) {
      const d: any = await Destination.findById(b.destination).select("location").lean();
      const f = d?.location ? await fetchForecast(d.location.lat, d.location.lng).catch(() => null) : null;
      tips.set(key, f?.days.find((x) => x.date === date)?.advice.slice(0, 2) || []);
    }
    const tip = tips.get(key)!, tipHtml = tip.length ? `<p style="background:#FFF4E0;padding:8px 12px;border-radius:8px">Weather today: ${tip.map(esc).join(" ")}</p>` : "";
    const wa = whatsappLink(`Guidelines ${b.reference}`);
    const name = names.get(key)!, win = entryWindowText(b.start, b.end), when = `${fmtTime(b.start)} to ${fmtTime(b.end)}`;
    const app = appUrl();
    if (b.contact?.email) {
      await sendEmail({ to: b.contact.email, subject: `Reminder: ${name} today at ${fmtTime(b.start)}`, html: `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;color:#26261F"><h2 style="font-family:Georgia,serif;color:#1F4D3A">Your visit is coming up</h2><p>${esc(name)} today, slot <b>${when}</b> (booking ${esc(b.reference)}).</p><p><b>${win}.</b> Please arrive inside this time and keep your QR ticket ready.</p>${tipHtml}${wa ? `<p><a href="${wa}">Tap here to get your visit guidelines on WhatsApp</a> (opens WhatsApp, just press send).</p>` : ""}<p>Too early or can't make it? You can move to another slot today, free, from your ticket${app ? ` at <a href="${app}/dashboard/tickets">${app}/dashboard/tickets</a>` : ""}, until your slot starts.</p></div>` }).catch(() => false);
    }
    if (b.contact?.phone && normalizePhone(b.contact.phone)) await sendSms(b.contact.phone, `HeritageHub: ${name} today, slot ${when}. ${win}. Booking ${b.reference}.${wa ? ` Guidelines on WhatsApp: ${wa}` : ""}${tip[0] ? ` ${tip[0]}` : ""} Change your slot from your ticket until it starts.`).catch(() => false);
    sent++;
  }
  return { checked: todays.length, due: due.length, sent, skipped };
}
