import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Booking } from "@/models";
import { ownerUpiQr } from "@/lib/collect";
import { lotFor, reservationFee } from "@/lib/parking";
import { limit } from "@/lib/ratelimit";

/**
 * UPI QR for a visitor's own payment, for the exact amount, paying the owner's UPI ID (PLATFORM_UPI_ID).
 *  ?bookingId=…                      ticket booking: amount is the booking total held on the server
 *  ?destination=…&pool=car|ev|…     parking prepayment: amount is the site's first-hour rate
 * The amount is always computed here, never taken from the browser.
 */
export const GET = handle(async (req) => {
  const me = await requireUser();
  await limit("checkoutqr", [String(me._id)], 60, 600);
  const sp = req.nextUrl.searchParams, id = sp.get("bookingId");
  if (id) {
    const b: any = await Booking.findOne({ _id: id, user: me._id }).select("reference status totalMinor holdExpiresAt").lean();
    if (!b) throw new ApiError(404, "Booking not found");
    if (b.status !== "pending") throw new ApiError(409, `This booking is ${b.status}`);
    if (b.holdExpiresAt && new Date(b.holdExpiresAt) < new Date()) throw new ApiError(410, "Your hold expired. Please book again.");
    return ok(await ownerUpiQr(b.totalMinor, `Tickets ${b.reference}`, b.reference));
  }
  const dest = sp.get("destination"), pool = sp.get("pool") || "car";
  if (!dest) throw new ApiError(400, "bookingId or destination is required");
  const { lot } = await lotFor(dest);
  if (!lot || !lot[pool]) throw new ApiError(404, "Parking isn't available here");
  const fee = reservationFee(lot[pool]);
  if (!(fee > 0)) throw new ApiError(409, "Nothing to pay for this reservation");
  return ok(await ownerUpiQr(fee, "Parking first hour"));
});
export const dynamic = "force-dynamic";
