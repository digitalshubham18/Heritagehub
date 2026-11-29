import { Destination, Notification, ParkingReservation, User } from "@/models";
import { sendSms } from "./notify";
import { expireNoShowsAfterClose, expireReservations } from "./parking";
import { fmtTime, istParts, toMin } from "./utils";

export const CLOSING_WINDOW_MIN = 60;
/** Minutes until closing if the site is open now and closes within the window; otherwise null. Pure, for tests. */
export function minutesToClose(hours: { open: string; close: string }, nowMin: number, window = CLOSING_WINDOW_MIN) {
  const left = toMin(hours.close) - nowMin;
  return nowMin >= toMin(hours.open) && left > 0 && left <= window ? left : null;
}

/**
 * Tells visitors with a parking reservation for today that the site closes within the hour. Each reservation is told once
 * (the notification key is unique per reservation). Run every 10 to 15 minutes from a scheduler.
 */
export async function sendClosingAlerts() {
  const { date, minutes } = istParts();
  const rows: any[] = await ParkingReservation.find({ date, status: { $in: ["reserved", "arrived"] } }).lean();
  let sent = 0;
  for (const r of rows) {
    const d: any = await Destination.findById(r.destination).select("name hours").lean();
    if (!d) continue;
    const left = minutesToClose(d.hours, minutes);
    if (left == null) continue;
    const message = `${d.name} closes at ${fmtTime(d.hours.close)} (in about ${left} min). Your parking ${r.reference} is booked for today, so please plan your exit.`;
    try { await Notification.create({ user: r.user, destination: r.destination, type: "booking", severity: "info", message, key: `closing:${r._id}`, meta: { reservation: String(r._id) } }); }
    catch (e: any) { if (e?.code === 11000) continue; throw e; } // already told
    const u: any = await User.findById(r.user).select("phone").lean();
    await sendSms(u?.phone, message).catch(() => undefined);
    sent++;
  }
  // After closing: free the spaces nobody turned up for and tell those visitors.
  const released = await expireNoShowsAfterClose(minutes, date);
  let expired = 0;
  for (const r of released) {
    const message = `Your parking ${r.reference} at ${r.siteName} was released because you did not arrive before closing (${fmtTime(r.closeAt)}).${r.prepaidMinor > 0 ? " The prepaid first-hour amount is not refundable for a no-show." : ""} You can book again for another day.`;
    try { await Notification.create({ user: r.user, destination: r.destination, type: "booking", severity: "info", message, key: `noshow:${r._id}`, meta: { reservation: String(r._id) } }); expired++; }
    catch (e: any) { if (e?.code !== 11000) throw e; }
  }
  await expireReservations(); // earlier days still marked reserved
  return { checked: rows.length, sent, released: released.length, noShowNotified: expired };
}
