import { AuditLog, Booking, CrowdObservation, Destination, Notification, Payment, User } from "@/models";
import { sendEmail } from "./notify";
import { inr, fmtTime, startOfDayIST, todayIST } from "./utils";

const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** Numbers for one day (today, IST) per site, plus platform-wide overrides and refunds. */
export async function dailySummary(date = todayIST()) {
  const from = startOfDayIST(date), to = new Date(from.getTime() + 864e5);
  const dests: any[] = await Destination.find({ active: true }).select("name").lean();
  const sites = [];
  for (const d of dests) {
    const bk: any[] = await Booking.find({ destination: d._id, date, status: { $in: ["confirmed", "completed"] } }).select("quantity checkedInCount").lean();
    const booked = bk.reduce((a, b) => a + b.quantity, 0), entered = bk.reduce((a, b) => a + (b.checkedInCount || 0), 0);
    const noShow = bk.filter((b) => !(b.checkedInCount > 0)).reduce((a, b) => a + b.quantity, 0);
    const hours: any[] = await CrowdObservation.find({ destination: d._id, date, source: "recorded" }).sort({ visitors: -1 }).limit(1).lean();
    sites.push({ name: d.name, booked, entered, noShow, busiestHour: hours[0] ? { hour: hours[0].hour, visitors: hours[0].visitors } : null });
  }
  const overrides = await AuditLog.countDocuments({ action: "entry.override", createdAt: { $gte: from, $lt: to } });
  const gateMoves = await AuditLog.countDocuments({ action: "entry.slot_move", createdAt: { $gte: from, $lt: to } });
  const refunds: any[] = await Payment.aggregate([{ $match: { type: "refund", status: "succeeded", createdAt: { $gte: from, $lt: to } } }, { $group: { _id: null, n: { $sum: 1 }, total: { $sum: "$amountMinor" } } }]);
  return { date, sites, overrides, gateMoves, refunds: { count: refunds[0]?.n || 0, totalMinor: refunds[0]?.total || 0 } };
}

export function summaryHtml(s: Awaited<ReturnType<typeof dailySummary>>) {
  const rows = s.sites.map((x) => `<tr><td style="padding:6px 10px">${esc(x.name)}</td><td style="padding:6px 10px;text-align:right">${x.booked}</td><td style="padding:6px 10px;text-align:right">${x.entered}</td><td style="padding:6px 10px;text-align:right">${x.noShow}</td><td style="padding:6px 10px;text-align:right">${x.busiestHour ? `${fmtTime(`${String(x.busiestHour.hour).padStart(2, "0")}:00`)} (${x.busiestHour.visitors})` : "n/a"}</td></tr>`).join("");
  return `<div style="font-family:system-ui,sans-serif;max-width:640px;margin:auto;color:#26261F"><h2 style="font-family:Georgia,serif;color:#1F4D3A">HeritageHub, ${esc(s.date)}</h2>
<table style="border-collapse:collapse;width:100%;font-size:14px"><thead><tr style="background:#EEF4F0;text-align:right"><th style="padding:6px 10px;text-align:left">Site</th><th style="padding:6px 10px">Booked</th><th style="padding:6px 10px">Entered</th><th style="padding:6px 10px">No-shows</th><th style="padding:6px 10px">Busiest hour</th></tr></thead><tbody>${rows}</tbody></table>
<p>Allowed in outside their slot: <b>${s.overrides}</b>. Moved to another slot at the gate: <b>${s.gateMoves}</b>. Refunds: <b>${s.refunds.count}</b> (${inr(s.refunds.totalMinor)}).</p>
<p style="font-size:12px;color:#777">Visitor counts are tickets booked, entries scanned and tickets nobody used. The busiest hour comes from recorded gate entries.</p></div>`;
}

/** Emails the summary to every administrator, once per day each. GET /api/cron/daily-summary in the evening (for example 9 pm IST). */
export async function sendDailySummary() {
  const s = await dailySummary(), html = summaryHtml(s);
  const admins: any[] = await User.find({ role: "admin", email: { $exists: true, $ne: "" } }).select("email").lean();
  let sent = 0;
  for (const a of admins) {
    const mark = await Notification.updateOne({ key: `daily:${s.date}:${a._id}` }, { $setOnInsert: { user: a._id, type: "daily_summary", message: `Daily summary for ${s.date} emailed` } }, { upsert: true });
    if (!mark.upsertedCount) continue;
    if (await sendEmail({ to: a.email, subject: `HeritageHub summary for ${s.date}`, html }).catch(() => false)) sent++;
  }
  return { date: s.date, admins: admins.length, sent };
}
