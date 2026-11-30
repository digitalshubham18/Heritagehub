import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Donation } from "@/models";
import { limit } from "@/lib/ratelimit";

export const POST = handle(async (req, { params }: { params: { id: string } }) => {
  const me = await requireUser();
  await limit("donate-utr", [String(me._id)], 20, 3600);
  const b = z.object({ utr: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{8,22}$/, "UPI reference (UTR) is 8 to 22 letters or digits") }).parse(await req.json());
  const d: any = await Donation.findOne({ _id: params.id, user: me._id, provider: "upi" });
  if (!d) throw new ApiError(404, "Donation not found");
  if (d.status !== "created") throw new ApiError(409, d.status === "verifying" ? "Already submitted. Waiting for the operator to confirm." : `This donation is ${d.status}`);
  if (await Donation.exists({ utr: b.utr, _id: { $ne: d._id }, status: { $in: ["verifying", "succeeded"] } })) throw new ApiError(409, "This UTR was already used for another donation");
  d.utr = b.utr; d.status = "verifying"; await d.save();
  return ok({ ok: true, status: "verifying" });
});