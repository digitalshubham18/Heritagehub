import { handle, ok, ApiError } from "@/lib/api";
import { Destination } from "@/models";
import { haversineKm, roughDrive } from "@/lib/geo";

const MAX_KM = 40; // straight-line distance within which two sites make a sensible same-day pair

/** Other bookable sites close to this one, with a rough drive time, so a visitor can plan two visits in one day. */
export const GET = handle(async (req) => {
  const slug = req.nextUrl.searchParams.get("destination");
  if (!slug) throw new ApiError(400, "destination is required");
  const here: any = await Destination.findOne({ slug, active: true }).select("location").lean();
  if (!here?.location) return ok({ items: [] });
  const all: any[] = await Destination.find({ active: true, slug: { $ne: slug } }).select("name slug city images location").lean();
  const items = all.filter((d) => d.location).map((d) => ({ d, km: haversineKm(here.location, d.location) })).filter((x) => x.km <= MAX_KM).sort((a, b) => a.km - b.km).slice(0, 4)
    .map(({ d, km }) => ({ slug: d.slug, name: d.name, city: d.city, image: d.images?.[0], ...roughDrive(km) }));
  return ok({ items });
});
export const dynamic = "force-dynamic";
