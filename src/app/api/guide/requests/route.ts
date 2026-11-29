import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { myGuide } from "@/lib/guide";
import { GuideRequest } from "@/models";

/** Requests addressed to this guide, and only this guide. The visitor's phone appears once the guide has accepted. */
export const GET = handle(async () => {
  const me = await requireUser(["guide"]);
  const g = await myGuide(me);
  const items: any[] = await GuideRequest.find({ guide: g._id }).sort({ date: 1, start: 1 }).limit(300).populate("user", "name phone").populate("booking", "reference quantity contact").populate("destination", "name city").lean();
  return ok({
    items: items.map((r) => ({
      _id: r._id, status: r.status, date: r.date, start: r.start, note: r.note, decisionNote: r.decisionNote, rating: r.rating, review: r.review, createdAt: r.createdAt,
      destination: r.destination, visitorName: r.user?.name, visitors: r.booking?.quantity, reference: r.booking?.reference,
      visitorPhone: r.status === "accepted" ? r.booking?.contact?.phone || r.user?.phone : undefined,
    })),
  });
});
export const dynamic = "force-dynamic";
