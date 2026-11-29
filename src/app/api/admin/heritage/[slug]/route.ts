import { z } from "zod";
import { ApiError, handle, ok } from "@/lib/api";
import { canAccessDestination, requireUser } from "@/lib/auth";
import { HeritageSite } from "@/models/heritage";
import { Booking, Destination } from "@/models";
import { todayIST } from "@/lib/utils";
import { clearHeritageCache } from "@/lib/heritage-cache";
import { clearDestinationsCache } from "@/lib/destinations-cache";
import { audit } from "@/lib/audit";

const body = z.object({
  closed: z.boolean(),
  reason: z.string().trim().max(200).optional(),
});

/**
 * Opens or closes a whole heritage site.
 *  - Directory-only site: it is marked Closed on every page (nothing else to switch off, there is no booking).
 *  - Site with online booking: the linked Destination is closed too, so new bookings stop, slots disappear and gate entry is refused until it is reopened.
 * Bookings that already exist are NOT cancelled here (use "Close a site" for a dated closure with refunds), but the response says how many are still upcoming.
 */
export const PATCH = handle(async (req, { params }) => {
  const me = await requireUser(["admin", "operator"]);
  const b = body.parse(await req.json());
  if (b.closed && (b.reason || "").length < 5) throw new ApiError(400, "Write the reason (at least 5 characters). Visitors will see it.");
  const slug = String(params.slug || "").toLowerCase();
  const site: any = await HeritageSite.findOne({ slug }).lean();
  if (!site) throw new ApiError(404, "Heritage site not found");

  const dest: any = site.bookableSlug ? await Destination.findOne({ slug: site.bookableSlug }).lean() : null;
  // Operators may only touch sites they manage; directory-only sites have no operator, so they are admin-only.
  if (me.role !== "admin" && !(dest && canAccessDestination(me, dest._id))) throw new ApiError(403, "Only an admin can open or close this site");

  const reason = b.closed ? b.reason!.trim() : "";
  await HeritageSite.updateOne({ slug }, b.closed ? { $set: { closed: true, closedReason: reason, closedAt: new Date() } } : { $set: { closed: false }, $unset: { closedReason: "", closedAt: "" } });
  let upcoming = 0;
  if (dest) {
    await Destination.updateOne({ _id: dest._id }, b.closed ? { $set: { closedAll: true, closedAllReason: reason, closedAllAt: new Date() } } : { $set: { closedAll: false }, $unset: { closedAllReason: "", closedAllAt: "" } });
    if (b.closed) upcoming = await Booking.countDocuments({ destination: dest._id, date: { $gte: todayIST() }, status: { $in: ["confirmed", "pending"] } });
  }
  clearHeritageCache(); clearDestinationsCache();
  await audit(me, b.closed ? "heritage.close" : "heritage.open", "HeritageSite", site._id, `${site.name} ${b.closed ? `closed: ${reason}` : "reopened"}${dest ? " (booking site updated too)" : ""}`);
  return ok({ ok: true, closed: b.closed, bookable: !!dest, upcomingBookings: upcoming });
});
export const dynamic = "force-dynamic";
