import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Destination, Donation } from "@/models";
import { createOrder, razorpayEnabled, razorpayKeyId } from "@/lib/razorpay";
import { ownerUpiQr } from "@/lib/collect";
import { limit } from "@/lib/ratelimit";

/**
 * Optional donation towards a site's upkeep. With Razorpay on, the visitor pays in the Razorpay window.
 * Otherwise a UPI QR is shown; the donation stays "created" until the visitor submits the UTR ("verifying"),
 * and only counts once an operator/admin confirms it (see /api/admin/donations/[id]).
 */
export const POST = handle(async (req) => {
  const me = await requireUser();
  await limit("donate", [String(me._id)], 10, 3600);
  const b = z.object({ destinationId: z.string(), bookingId: z.string().optional(), amountMinor: z.number().int().min(1000, "The smallest donation is ₹10").max(5_000_000, "The largest donation is ₹50,000") }).parse(await req.json());
  const dest: any = await Destination.findOne({ _id: b.destinationId, active: true }).select("name").lean();
  if (!dest) throw new ApiError(404, "Site not found");

  if (razorpayEnabled()) {
    const d: any = await Donation.create({ user: me._id, destination: dest._id, booking: b.bookingId, amountMinor: b.amountMinor, name: me.name, email: me.email, provider: "razorpay" });
    const order = await createOrder(b.amountMinor, `don_${String(d._id).slice(-10)}`, { donation: String(d._id), site: dest.name });
    d.providerOrderId = order.id; await d.save();
    return ok({ requiresAction: true, order: { id: order.id, amount: order.amount, currency: order.currency, keyId: razorpayKeyId() } });
  }

  // UPI QR: build it first so a missing PLATFORM_UPI_ID fails before any row is created
  const probe = String(Date.now()).slice(-10);
  await ownerUpiQr(b.amountMinor, `Donation ${dest.name}`.slice(0, 40), `DON${probe}`);
  const d: any = await Donation.create({ user: me._id, destination: dest._id, booking: b.bookingId, amountMinor: b.amountMinor, name: me.name, email: me.email, provider: "upi" });
  const ref = `DON${String(d._id).slice(-10)}`;
  const q = await ownerUpiQr(b.amountMinor, `Donation ${dest.name}`.slice(0, 40), ref);
  return ok({ requiresAction: true, upi: { id: String(d._id), qr: q.qr, uri: q.uri, payee: q.payee, ref, amountMinor: b.amountMinor } });
});