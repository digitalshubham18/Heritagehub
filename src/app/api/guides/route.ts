import { handle, ok } from "@/lib/api";
import { Destination, Guide, GuideRequest } from "@/models";

/** Public: active guides for a site (no phone numbers), with their average rating. */
export const GET = handle(async (req) => {
  const slug = req.nextUrl.searchParams.get("destination");
  const dest: any = slug ? await Destination.findOne({ slug, active: true }).select("_id").lean() : null;
  if (!dest) return ok({ items: [] });
  const guides: any[] = await Guide.find({ destination: dest._id, active: true }).select("-phone").sort({ name: 1 }).lean();
  const rated: any[] = await GuideRequest.aggregate([{ $match: { guide: { $in: guides.map((g) => g._id) }, rating: { $exists: true } } }, { $group: { _id: "$guide", avg: { $avg: "$rating" }, n: { $sum: 1 } } }]);
  return ok({ items: guides.map((g) => { const r = rated.find((x) => String(x._id) === String(g._id)); return { ...g, rating: r ? Math.round(r.avg * 10) / 10 : null, ratings: r?.n || 0 }; }) });
});
export const dynamic = "force-dynamic";
