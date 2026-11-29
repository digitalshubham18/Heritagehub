import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { GuideRequest } from "@/models";
import { todayIST } from "@/lib/utils";

/** The visitor cancels a request, or rates the guide after the visit day. */
export const PATCH = handle(async (req, { params }) => {
  const me = await requireUser();
  const b = z.object({ action: z.literal("cancel").optional(), rating: z.number().int().min(1).max(5).optional(), review: z.string().trim().max(400).optional() }).parse(await req.json());
  const r: any = await GuideRequest.findOne({ _id: params.id, user: me._id });
  if (!r) throw new ApiError(404, "Request not found");
  if (b.action === "cancel") { if (!["requested", "accepted"].includes(r.status)) throw new ApiError(409, "This request is already closed"); r.status = "cancelled"; }
  else if (b.rating) { if (r.status !== "accepted" || r.date > todayIST()) throw new ApiError(409, "You can rate an accepted guide on or after the visit day"); r.rating = b.rating; r.review = b.review; }
  else throw new ApiError(400, "Nothing to change");
  await r.save();
  return ok({ request: r });
});
