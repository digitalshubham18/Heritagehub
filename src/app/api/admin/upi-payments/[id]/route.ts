import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { canAccessDestination, requireUser } from "@/lib/auth";
import { Booking, Notification, ParkingReservation, Payment } from "@/models";
import { cancelUnpaidBooking, confirmPendingUpi, rejectPendingUpi } from "@/lib/booking";
import { cancelUnpaidReservation } from "@/lib/parking";
import { audit } from "@/lib/audit";
import { limit } from "@/lib/ratelimit";

const schema = z.object({ action: z.enum(["verify", "reject"]), note: z.string().trim().max(200).optional() });

/**
 * A manager checks the UTR in the bank app, then:
 *   verify: the payment is real, the ticket or parking stays confirmed.
 *   reject: no such payment arrived. The ticket or reservation is cancelled, seats/space are freed, nothing is refunded, the visitor is told.
 */
export const POST = handle(async (req, { params }: { params: { id: string } }) => {
  const me = await requireUser(["admin", "operator"]);
  await limit("upi-verify", [String(me._id)], 200, 3600);
  const b = schema.parse(await req.json());
  const p: any = await Payment.findById(params.id).lean();
  if (!p || !/^UPI_/.test(p.providerRef || "") || p.type !== "charge") throw new ApiError(404, "Payment not found");
  const booking: any = p.booking ? await Booking.findById(p.booking).lean() : null;
  const res: any = p.parkingReservation ? await ParkingReservation.findById(p.parkingReservation).lean() : null;
  const target = booking || res;
  if (!target || !canAccessDestination(me, target.destination)) throw new ApiError(404, "Payment not found");
  if (p.verification) throw new ApiError(409, `Already ${p.verification}`);
  if (b.action === "reject" && !b.note) throw new ApiError(400, "Say why you are rejecting it (for example: no credit of this amount with this UTR)");
  const waiting = booking?.status === "pending"; // new flow: the ticket is only issued when you verify
  if (b.action === "verify" && waiting) await confirmPendingUpi(booking, p, me.name || "a manager", String(me._id));
  if (b.action === "reject" && waiting) await rejectPendingUpi(booking, `UPI payment not found (UTR ${String(p.providerRef).slice(4)}). ${b.note}`, me);
  else   if (b.action === "reject") {
    // Cancel first: if the ticket was already used we stop here and leave the payment unmarked.
    const reason = `UPI payment not found (UTR ${String(p.providerRef).slice(4)}). ${b.note}`;
    if (booking) await cancelUnpaidBooking(booking, me, reason); else await cancelUnpaidReservation(me, res._id, reason);
  }
  const done: any = await Payment.findOneAndUpdate({ _id: p._id, verification: { $exists: false } }, { verification: b.action === "verify" ? "verified" : "rejected", verifiedBy: me._id, verifiedAt: new Date(), verifyNote: b.note || undefined, ...(b.action === "reject" ? { status: "failed", failureReason: "UPI payment not found by manager" } : {}) }, { new: true }).lean();
  if (!done) throw new ApiError(409, "Someone else just checked this payment");
  if (b.action === "reject") {
    const what = booking ? `your ticket ${booking.reference}` : `your parking reservation ${res.reference}`;
    await Notification.create({ user: p.user, destination: target.destination, type: "booking", severity: "warning", message: `We could not find your UPI payment (UTR ${String(p.providerRef).slice(4)}), so ${what} was cancelled. If you did pay, contact support with your UTR and payment screenshot and we will fix it.`, key: `upirej:${p._id}` }).catch(() => undefined);
  }
  await audit(me, b.action === "verify" ? "upi.verify" : "upi.reject", "Payment", p._id, `${b.action === "verify" ? "Verified" : "Rejected"} UPI payment ${String(p.providerRef).slice(4)} for ${(booking || res).reference}`, { note: b.note });
  return ok({ id: p._id, verification: done.verification });
});
