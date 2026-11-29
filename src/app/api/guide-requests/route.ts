import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Booking, Guide, GuideRequest } from "@/models";
import { todayIST, fmtDate } from "@/lib/utils";
import { User } from "@/models";
import { sendEmail } from "@/lib/notify";

/** The signed-in visitor's guide requests (optionally for one booking). The guide's phone is shown only after the guide accepted. */
export const GET = handle(async (req) => {
  const me = await requireUser();
  const f: any = { user: me._id }, bid = req.nextUrl.searchParams.get("bookingId");
  if (bid) f.booking = bid;
  const items: any[] = await GuideRequest.find(f).sort({ createdAt: -1 }).limit(50).populate("guide", "name languages priceMinor phone").lean();
  return ok({ items: items.map((r) => ({ ...r, guide: r.guide ? { ...r.guide, phone: r.status === "accepted" ? r.guide.phone : undefined } : r.guide })) });
});

/** Ask a guide to join a booked visit. Payment is made to the guide at the meeting point. */
export const POST = handle(async (req) => {
  const me = await requireUser();
  const b = z.object({ bookingId: z.string(), guideId: z.string(), note: z.string().trim().max(300).optional() }).parse(await req.json());
  const bk: any = await Booking.findOne({ _id: b.bookingId, user: me._id }).lean();
  if (!bk || bk.status !== "confirmed") throw new ApiError(404, "Confirmed booking not found");
  if (bk.date < todayIST()) throw new ApiError(409, "This visit date has passed");
  const g: any = await Guide.findOne({ _id: b.guideId, active: true }).lean();
  if (!g || String(g.destination) !== String(bk.destination)) throw new ApiError(400, "This guide is not available at this site");
  if (await GuideRequest.exists({ booking: bk._id, status: { $in: ["requested", "accepted"] } })) throw new ApiError(409, "You already have a guide request for this booking. Cancel it first to choose someone else.");
  const request = await GuideRequest.create({ booking: bk._id, user: me._id, guide: g._id, destination: bk.destination, date: bk.date, start: bk.start, note: b.note });
  const gu: any = g.user ? await User.findById(g.user).select("email").lean() : null; // tell the guide, who is the only one who can answer
  if (gu?.email) sendEmail({ to: gu.email, subject: `New guide request for ${fmtDate(bk.date)}`, html: `<p>You have a new request from a visitor for ${fmtDate(bk.date)} at ${bk.start} (${bk.quantity} visitor${bk.quantity === 1 ? "" : "s"}). Sign in to HeritageHub and open your guide dashboard to accept or decline.</p>` }).catch(() => false);
  return ok({ request }, 201);
});
