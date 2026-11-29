import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Destination, Donation } from "@/models";
import { verifySignature } from "@/lib/razorpay";
import { sendEmail } from "@/lib/notify";
import { inr } from "@/lib/utils";

export const POST = handle(async (req) => {
  const me = await requireUser();
  const b = z.object({ razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string() }).parse(await req.json());
  const d: any = await Donation.findOne({ providerOrderId: b.razorpay_order_id, user: me._id });
  if (!d) throw new ApiError(404, "Donation not found");
  if (d.status === "succeeded") return ok({ ok: true, reference: d.providerRef });
  if (!verifySignature(b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature)) { d.status = "failed"; await d.save(); throw new ApiError(400, "The payment could not be verified"); }
  d.status = "succeeded"; d.providerRef = b.razorpay_payment_id; await d.save();
  const dest: any = await Destination.findById(d.destination).select("name").lean();
  await sendEmail({ to: me.email, subject: `Thank you for supporting ${dest?.name || "this site"}`, html: `<p>Thank you for your donation of <b>${inr(d.amountMinor)}</b> towards the upkeep of ${dest?.name || "this site"}. Payment ID ${b.razorpay_payment_id}.</p><p style="color:#777;font-size:12px">This is an acknowledgement, not a tax-exemption receipt.</p>` }).catch(() => false);
  return ok({ ok: true, reference: b.razorpay_payment_id });
});
