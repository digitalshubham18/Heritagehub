import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { reviewSchema } from "@/lib/validators";
import { limit } from "@/lib/ratelimit";
import { Booking, Review } from "@/models";
import { createReview } from "@/lib/reviews";

export const GET = handle(async (req) => {
  if (req.nextUrl.searchParams.get("mine") === "1") {
    const me = await requireUser();
    return ok({ items: (await Review.find({ user: me._id }).lean()).map((r: any) => ({ id: r._id, destination: String(r.destination), rating: r.rating, comment: r.comment, aspects: r.aspects || null, at: r.createdAt })) });
  }
  const id = req.nextUrl.searchParams.get("destination");
  if (!id) throw new ApiError(400, "destination is required");
  const items = await Review.find({ destination: id }).sort({ createdAt: -1 }).limit(30).populate("user", "name").lean();
  return ok({ items: items.map((r: any) => ({ id: r._id, rating: r.rating, comment: r.comment, name: r.user?.name || "Visitor", at: r.createdAt })) });
});
export const POST = handle(async (req) => {
  const me = await requireUser(["tourist", "admin"]);
  await limit("review", [String(me._id)], 10, 3600);
  const b = reviewSchema.parse(await req.json());
  // Only people who really visited can review: a booking that gate staff checked in, or a completed one.
  if (me.role === "tourist" && !(await Booking.exists({ user: me._id, destination: b.destinationId, $or: [{ status: "completed" }, { checkedInCount: { $gt: 0 } }] }))) throw new ApiError(403, "You can review a site after you have visited it.");
  await createReview(me._id, b.destinationId, b.rating, b.comment, b.aspects);
  return ok({ ok: true });
});

export const dynamic = "force-dynamic";
