import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { canAccessDestination, requireUser } from "@/lib/auth";
import { Booking, Destination, TimeSlot } from "@/models";
import { cancelBooking, rejectPendingUpi } from "@/lib/booking";
import { addDays, todayIST } from "@/lib/utils";
import { audit } from "@/lib/audit";

const MAX_DAYS = 14;
const datesBetween = (from: string, to: string) => { const out: string[] = []; for (let d = from; d <= to && out.length <= MAX_DAYS; d = addDays(d, 1)) out.push(d); return out; };
const q = z.object({ destinationId: z.string(), from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });

async function affected(destinationId: string, dates: string[]) {
  const list: any[] = await Booking.find({ destination: destinationId, date: { $in: dates }, status: { $in: ["confirmed", "pending"] }, checkedInCount: { $not: { $gt: 0 } } }).lean();
  return { confirmed: list.filter((b) => b.status === "confirmed"), pending: list.filter((b) => b.status === "pending") };
}
function check(me: any, from: string, to: string) {
  if (from < todayIST()) throw new ApiError(400, "The first date cannot be in the past");
  if (to < from) throw new ApiError(400, "The last date is before the first date");
  const dates = datesBetween(from, to);
  if (dates.length > MAX_DAYS) throw new ApiError(400, `Close at most ${MAX_DAYS} days at a time`);
  return dates;
}

/** Preview: how many bookings and how much money a closure would affect. */
export const GET = handle(async (req) => {
  const me = await requireUser(["admin", "operator"]);
  const p = q.parse(Object.fromEntries(req.nextUrl.searchParams));
  if (!canAccessDestination(me, p.destinationId)) throw new ApiError(403, "Not allowed for this site");
  const dates = check(me, p.from, p.to), a = await affected(p.destinationId, dates);
  return ok({ dates, confirmed: a.confirmed.length, pending: a.pending.length, visitors: a.confirmed.reduce((n, b) => n + b.quantity, 0), refundMinor: a.confirmed.reduce((n, b) => n + (b.totalMinor || 0), 0) });
});

/**
 * Closes a site for one or more days: adds the closure (no new bookings), cancels every booking for those days that nobody has entered with, refunds in full and
 * tells each visitor the reason by email. Bookings waiting for payment are released. Visitors who already entered are left alone.
 */
export const POST = handle(async (req) => {
  const me = await requireUser(["admin", "operator"]);
  const b = q.extend({ reason: z.string().trim().min(5, "Write the reason (at least 5 characters). Visitors will see it.").max(200) }).parse(await req.json());
  if (!canAccessDestination(me, b.destinationId)) throw new ApiError(403, "Not allowed for this site");
  const dates = check(me, b.from, b.to), dest: any = await Destination.findById(b.destinationId);
  if (!dest) throw new ApiError(404, "Site not found");
  for (const d of dates) if (!dest.closures.some((c: any) => c.date === d)) dest.closures.push({ date: d, reason: b.reason });
  await dest.save();
  await TimeSlot.updateMany({ destination: dest._id, date: { $in: dates } }, { closed: true, closedReason: b.reason });
  const a = await affected(String(dest._id), dates);
  let cancelled = 0, released = 0, failed = 0, refundMinor = 0;
  for (const bk of a.confirmed) {
    try { const u: any = await cancelBooking(bk, me, `${dest.name} is closed: ${b.reason}`, true); cancelled++; refundMinor += u?.refundMinor || 0; } catch { failed++; }
  }
  for (const bk of a.pending) { try { await rejectPendingUpi(bk, `${dest.name} is closed: ${b.reason}`, me); released++; } catch { failed++; } }
  await audit(me, "site.closure", "Destination", dest._id, `${dest.name} closed ${dates[0]}${dates.length > 1 ? ` to ${dates[dates.length - 1]}` : ""}: ${b.reason}. ${cancelled} booking(s) cancelled and refunded, ${released} unpaid released, ${failed} failed.`);
  return ok({ dates, cancelled, released, failed, refundMinor });
});
export const dynamic = "force-dynamic";
