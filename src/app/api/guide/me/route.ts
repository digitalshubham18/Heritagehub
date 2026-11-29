import { z } from "zod";
import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { myGuide } from "@/lib/guide";
import { Guide, GuideRequest } from "@/models";

/** The signed-in guide's own profile and a few numbers for the dashboard. */
export const GET = handle(async () => {
  const me = await requireUser(["guide"]);
  const g = await myGuide(me);
  const [pending, accepted, rated]: any[] = await Promise.all([
    GuideRequest.countDocuments({ guide: g._id, status: "requested" }),
    GuideRequest.countDocuments({ guide: g._id, status: "accepted" }),
    GuideRequest.aggregate([{ $match: { guide: g._id, rating: { $exists: true } } }, { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } }]),
  ]);
  return ok({ guide: g, email: me.email, stats: { pending, accepted, rating: rated[0] ? Math.round(rated[0].avg * 10) / 10 : null, ratings: rated[0]?.n || 0 } });
});

/** A guide can update their own contact details and switch availability. The fee and the site stay with the operator. */
export const PATCH = handle(async (req) => {
  const me = await requireUser(["guide"]);
  const g = await myGuide(me);
  const b = z.object({ phone: z.string().trim().max(20).optional(), bio: z.string().trim().max(400).optional(), languages: z.array(z.string().trim().max(30)).max(8).optional(), active: z.boolean().optional() }).parse(await req.json());
  const doc: any = await Guide.findById(g._id);
  for (const k of ["phone", "bio", "languages", "active"] as const) if (b[k] !== undefined) doc[k] = b[k];
  await doc.save();
  return ok({ guide: doc });
});
export const dynamic = "force-dynamic";
