import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { canAccessDestination, requireUser } from "@/lib/auth";
import { Destination, Donation } from "@/models";
import { sendEmail } from "@/lib/notify";
import { audit } from "@/lib/audit";
import { limit } from "@/lib/ratelimit";
import { inr } from "@/lib/utils";

const schema = z.object({ action: z.enum(["verify", "reject"]), note: z.string().trim().max(200).optional() });
const OPEN = ["verifying", "created"];

export const POST = handle(async (req, { params }: { params: { id: string } }) => {
  const me = await requireUser(["admin", "operator"]);
  await limit("donation-verify", [String(me._id)], 200, 3600);
  const b = schema.parse(await req.json());
  const d: any = await Donation.findById(params.id).lean();
  if (!d || !canAccessDestination(me, d.destination)) throw new ApiError(404, "Donation not found");
  if (!OPEN.includes(d.status)) throw new ApiError(409, `Already ${d.status}`);
  if (b.action === "reject" && !b.note) throw new ApiError(400, "Say why you are rejecting it (for example: no credit of this amount)");
  const utr = d.utr || "not entered";
  const upd: any = await Donation.findOneAndUpdate(
    { _id: d._id, status: { $in: OPEN } },
    { status: b.action === "verify" ? "succeeded" : "rejected", providerRef: b.action === "verify" ? (d.utr ? `UPI_${d.utr}` : `DON${String(d._id).slice(-10)}`) : undefined, verifiedBy: me._id, verifiedAt: new Date(), verifyNote: b.note || undefined },
    { new: true }
  ).lean();
  if (!upd) throw new ApiError(409, "Someone else just checked this donation");
  const dest: any = await Destination.findById(d.destination).select("name").lean();
  const site = dest?.name || "this site";
  if (d.email) {
    if (b.action === "verify") await sendEmail({ to: d.email, subject: `Your donation to ${site} is confirmed`, html: `<p>Hello ${d.name || ""},</p><p>Your donation of <b>${inr(d.amountMinor)}</b> towards the upkeep of ${site} has been <b>confirmed</b> by the site operator. UPI reference ${utr}.</p><p>Thank you for your support.</p><p style="color:#777;font-size:12px">This is an acknowledgement, not a tax-exemption receipt.</p>` }).catch(() => false);
    else await sendEmail({ to: d.email, subject: `We could not confirm your donation to ${site}`, html: `<p>Hello ${d.name || ""},</p><p>We could not find your UPI payment of <b>${inr(d.amountMinor)}</b> (UTR ${utr}) for ${site}. Reason: ${b.note}</p><p>If you did pay, please contact support with your UTR and a screenshot.</p>` }).catch(() => false);
  }
  await audit(me, b.action === "verify" ? "donation.verify" : "donation.reject", "Donation", d._id, `${b.action === "verify" ? "Confirmed" : "Rejected"} donation ${inr(d.amountMinor)} (UTR ${utr}) for ${site}`, { note: b.note });
  return ok({ id: d._id, status: upd.status });
});