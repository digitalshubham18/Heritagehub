import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Destination, Donation } from "@/models";
import { createOrder, razorpayEnabled, razorpayKeyId } from "@/lib/razorpay";
import { limit } from "@/lib/ratelimit";
import { sendEmail } from "@/lib/notify";
import { inr } from "@/lib/utils";

/**
 * Optional donation towards a site's upkeep, paid separately from the ticket (it is not part of the ticket's GST invoice and is not refunded with it).
 * With Razorpay on, this creates an order the visitor pays in the Razorpay window; otherwise the simulated gateway records it straight away (demo).
 */
export const POST = handle(async (req) => {
  const me = await requireUser();
  await limit("donate", [String(me._id)], 10, 3600);
  const b = z.object({ destinationId: z.string(), bookingId: z.string().optional(), amountMinor: z.number().int().min(1000, "The smallest donation is ₹10").max(5_000_000, "The largest donation is ₹50,000") }).parse(await req.json());
  const dest: any = await Destination.findOne({ _id: b.destinationId, active: true }).select("name").lean();
  if (!dest) throw new ApiError(404, "Site not found");
  const d: any = await Donation.create({ user: me._id, destination: dest._id, booking: b.bookingId, amountMinor: b.amountMinor, name: me.name, email: me.email, provider: razorpayEnabled() ? "razorpay" : "simulated" });
  if (razorpayEnabled()) {
    const order = await createOrder(b.amountMinor, `don_${String(d._id).slice(-10)}`, { donation: String(d._id), site: dest.name });
    d.providerOrderId = order.id; await d.save();
    return ok({ requiresAction: true, order: { id: order.id, amount: order.amount, currency: order.currency, keyId: razorpayKeyId() } });
  }
  d.status = "succeeded"; d.providerRef = `SIM_${String(d._id).slice(-8)}`; await d.save();
  await sendEmail({ to: me.email, subject: `Thank you for supporting ${dest.name}`, html: `<p>Thank you for your donation of <b>${inr(b.amountMinor)}</b> towards the upkeep of ${dest.name}. Reference ${d.providerRef}.</p><p style="color:#777;font-size:12px">This is an acknowledgement, not a tax-exemption receipt.</p>` }).catch(() => false);
  return ok({ ok: true, reference: d.providerRef });
});
