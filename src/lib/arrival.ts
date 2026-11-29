import { ApiError } from "./api";
import { Booking, Destination, TimeSlot } from "@/models";
import { releaseSeats } from "./booking";
import { ensureSlots } from "./slots";
import { istParts, toMin } from "./utils";

export const FREE_VISITOR_MOVES = 1;

/** Slots on the booking's day that this booking could move to: open, not over, and with room for everyone on the ticket. */
export async function alternativeSlots(booking: any) {
  const dest: any = await Destination.findById(booking.destination).lean();
  if (!dest) return [];
  const { date, minutes } = istParts();
  const slots = await ensureSlots(dest, booking.date);
  return slots.filter((s: any) => s._id && String(s._id) !== String(booking.slot) && !s.closed && (s.capacity || 0) - (s.booked || 0) >= booking.quantity && !(booking.date === date && toMin(s.end) <= minutes));
}
/** The next slot that starts from now on and has room. Used by the gate "Move to next available slot" button. */
export async function nextAvailableSlot(booking: any) {
  const { date, minutes } = istParts();
  const alts = await alternativeSlots(booking);
  return alts.find((s: any) => booking.date !== date || toMin(s.start) >= minutes) || null;
}

/**
 * Moves a confirmed, not-yet-entered booking to another slot of the same day. The new seats are held first (atomically, only if there is room),
 * then the booking is switched, then the old seats are released, so a failure at any step never leaves the visitor without a seat or oversells a slot.
 * Visitors get FREE_VISITOR_MOVES free move: before their slot starts, or, if they are running late and have not entered, to a later slot that has not started. Gate staff can move at any time on the day.
 */
export async function changeSlot(actor: any, booking: any, slotId: string, who: "visitor" | "staff") {
  const { date, minutes } = istParts();
  if (booking.status !== "confirmed") throw new ApiError(409, `This booking is ${booking.status}, so its slot can't be changed`);
  if ((booking.checkedInCount || 0) > 0) throw new ApiError(409, "Visitors on this booking have already entered");
  if (booking.date < date) throw new ApiError(409, "This ticket is for a day that has passed");
  if (who === "visitor" && (booking.slotChanges || 0) >= FREE_VISITOR_MOVES) throw new ApiError(409, "You have already used your free slot change. Please ask the staff at the gate.");
  const target: any = await TimeSlot.findById(slotId).lean();
  // A visitor who has not arrived yet may still move after their slot started (running late), but only to a slot that has not started yet.
  if (who === "visitor" && booking.date === date && minutes >= toMin(booking.start) && !(target && toMin(target.start) > minutes)) throw new ApiError(409, "Your slot has already started. You can move to a slot that has not started yet, or ask the staff at the gate.");
  if (!target || String(target.destination) !== String(booking.destination) || target.date !== booking.date) throw new ApiError(400, "Choose a slot on the same day at the same place");
  if (String(target._id) === String(booking.slot)) throw new ApiError(400, "That is already your slot");
  if (target.closed) throw new ApiError(409, "That slot is closed");
  if (booking.date === date && toMin(target.end) <= minutes) throw new ApiError(409, "That slot has already ended");
  const qty = booking.quantity;
  const held = await TimeSlot.updateOne({ _id: target._id, closed: { $ne: true }, $expr: { $lte: [{ $add: ["$booked", qty] }, "$capacity"] } }, { $inc: { booked: qty } });
  if (!held.modifiedCount) throw new ApiError(409, "That slot just filled up. Please choose another.");
  const from: any = await TimeSlot.findById(booking.slot).lean();
  const update: any = {
    $set: { slot: target._id, start: target.start, end: target.end },
    $push: { history: { at: new Date(), event: "slot_changed", by: String(actor._id), note: `${booking.start}-${booking.end} to ${target.start}-${target.end} (${who === "visitor" ? "by visitor" : "by gate staff"})` } },
  };
  if (who === "visitor") update.$inc = { slotChanges: 1 };
  update.$unset = { lateNudgeAt: 1, missedNoticeAt: 1, ...(booking.seatsReleasedAt ? { seatsReleasedAt: 1 } : {}) }; // new slot: late/missed messages start fresh, and it holds the seats again
  const upd: any = await Booking.findOneAndUpdate({ _id: booking._id, status: "confirmed", slot: booking.slot, checkedInCount: { $not: { $gt: 0 } } }, update, { new: true }).lean();
  if (!upd) {
    await TimeSlot.updateOne({ _id: target._id, booked: { $gte: qty } }, { $inc: { booked: -qty } });
    throw new ApiError(409, "This booking was just changed. Refresh and try again.");
  }
  if (from && !booking.seatsReleasedAt) await releaseSeats(from._id, qty);
  return upd;
}
