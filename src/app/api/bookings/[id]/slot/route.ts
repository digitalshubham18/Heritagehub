import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { canAccessDestination, requireUser } from "@/lib/auth";
import { Booking } from "@/models";
import { alternativeSlots, changeSlot, FREE_VISITOR_MOVES } from "@/lib/arrival";
import { entryWindowText } from "@/lib/entry-window";
import { audit } from "@/lib/audit";
import { istParts, toMin } from "@/lib/utils";

async function load(id: string, me: any) {
  const b: any = await Booking.findById(id).lean();
  if (!b) throw new ApiError(404, "Booking not found");
  const mine = String(b.user) === String(me._id);
  if (!mine && !canAccessDestination(me, b.destination)) throw new ApiError(404, "Booking not found");
  return { b, mine };
}

/** Other slots on the same day this ticket could move to. */
export const GET = handle(async (_req, { params }) => {
  const me = await requireUser();
  const { b, mine } = await load(params.id, me);
  if (!mine) throw new ApiError(403, "Only the ticket holder can change the slot here");
  let slots = b.status === "confirmed" && !(b.checkedInCount > 0) ? await alternativeSlots(b) : [];
  const { date, minutes } = istParts();
  if (b.date === date && minutes >= toMin(b.start)) slots = slots.filter((s: any) => toMin(s.start) > minutes); // running late: only slots that have not started
  return ok({ freeMovesLeft: Math.max(0, FREE_VISITOR_MOVES - (b.slotChanges || 0)), slots: slots.map((s: any) => ({ id: s._id, start: s.start, end: s.end, left: s.capacity - s.booked, window: entryWindowText(s.start, s.end) })) });
});

/** Visitor moves their own ticket (free, once: before the slot starts, or later today if they have not arrived). Managers can move any ticket for their sites. */
export const POST = handle(async (req, { params }) => {
  const me = await requireUser();
  const { slotId } = z.object({ slotId: z.string().min(1) }).parse(await req.json());
  const { b, mine } = await load(params.id, me);
  if (!mine && !["admin", "operator", "staff"].includes(me.role)) throw new ApiError(403, "Not allowed");
  const upd = await changeSlot(me, b, slotId, mine ? "visitor" : "staff");
  await audit(me, "booking.slot_change", "Booking", b._id, `${b.reference}: slot ${b.start}-${b.end} to ${upd.start}-${upd.end}`);
  return ok({ booking: upd, window: entryWindowText(upd.start, upd.end) });
});
export const dynamic = "force-dynamic";
