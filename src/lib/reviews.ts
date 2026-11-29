import { Types } from "mongoose";
import { Destination, Review } from "@/models";
import { ApiError } from "./api";

export const REVIEW_LOCKED = "You have already reviewed this site. A review can only be submitted once and can't be changed afterwards.";

/** Keeps only the four known aspects, each a whole number 1 to 5. Empty means no aspect ratings. */
export function cleanAspects(a?: Record<string, number | undefined> | null) {
  const out: Record<string, number> = {};
  for (const k of ["management", "cleanliness", "information", "facilities"]) { const v = a?.[k]; if (Number.isInteger(v) && v! >= 1 && v! <= 5) out[k] = v!; }
  return Object.keys(out).length ? out : undefined;
}

/**
 * Saves a visitor's review of a site. ONE review per visitor per site, written once: a second attempt is refused (nothing is overwritten),
 * which also stops two quick taps or two open tabs from changing it. Shared by the signed-in reviews page and the one-tap link sent to the visitor's phone.
 */
export async function createReview(userId: any, destinationId: any, rating: number, comment?: string, aspects?: Record<string, number | undefined> | null) {
  if (await Review.exists({ user: userId, destination: destinationId })) throw new ApiError(409, REVIEW_LOCKED);
  try { await Review.create({ user: userId, destination: destinationId, rating, comment: comment || undefined, aspects: cleanAspects(aspects) }); }
  catch (e: any) { if (e?.code === 11000) throw new ApiError(409, REVIEW_LOCKED); throw e; } // the unique index catches a race
  const [agg] = await Review.aggregate([{ $match: { destination: new Types.ObjectId(String(destinationId)) } }, { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } }]);
  if (agg) await Destination.updateOne({ _id: destinationId }, { rating: Math.round(agg.avg * 10) / 10, ratingCount: agg.n });
}
