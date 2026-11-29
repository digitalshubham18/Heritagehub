import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { Booking, Destination, Review } from "@/models";
import { parseCode } from "@/lib/booking";
import { limit } from "@/lib/ratelimit";
import { createReview } from "@/lib/reviews";
import { aspectsSchema } from "@/lib/validators";
import { withPhotosAndCredits } from "@/lib/site-photos";

/**
 * One-tap rating from the link sent to the visitor's phone after they entered the site. The signed ticket code in the address is the key (like holding the ticket),
 * so no sign-in is needed, and it only works for a booking that gate staff actually checked in.
 */
async function load(raw: string) {
  const parsed = parseCode(decodeURIComponent(raw));
  if (!parsed?.signed) throw new ApiError(404, "This rating link is not valid. Open it from the message we sent you.");
  const b: any = await Booking.findOne({ reference: parsed.ref }).lean();
  if (!b || !["confirmed", "completed"].includes(b.status)) throw new ApiError(404, "We could not find this visit.");
  if (!(b.checkedInCount > 0)) throw new ApiError(409, "You can rate this place after you have entered it.");
  return b;
}
export const GET = handle(async (_req, { params }) => {
  const b = await load(params.code);
  const d: any = await Destination.findById(b.destination).select("name slug city state type images").lean();
  const photos = await withPhotosAndCredits({ slug: d.slug, images: d.images || [] }, 2).then((r) => r.images).catch(() => d.images || []);
  const mine: any = await Review.findOne({ user: b.user, destination: b.destination }).lean();
  return ok({ destination: { name: d.name, slug: d.slug, place: [d.city, d.state].filter(Boolean).join(", "), type: d.type, photo: photos[0] || null }, visitDate: b.date, mine: mine ? { rating: mine.rating, comment: mine.comment || "", aspects: mine.aspects || null, at: mine.createdAt } : null });
});
export const POST = handle(async (req, { params }) => {
  const b = await load(params.code);
  await limit("rate-link", [b.reference], 10, 3600);
  const body = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(500).optional(), aspects: aspectsSchema }).parse(await req.json());
  await createReview(b.user, b.destination, body.rating, body.comment || undefined, body.aspects);
  return ok({ ok: true });
});
export const dynamic = "force-dynamic";
