import { Booking, TimeSlot } from "@/models";
import { lateMin } from "./entry-window";
import { istParts, toMin } from "./utils";

/**
 * Gives back the seats of today's tickets that nobody used once the entry window has closed (slot end + ENTRY_SLOT_GRACE_MINUTES).
 * Capacity counts and "seats left" are corrected, and the booking is flagged (seatsReleasedAt). The ticket itself stays valid, so staff can still
 * admit the visitor with a note, and nothing is refunded. The waitlist is NOT told: the slot is already over.
 * Call it every 15 minutes: GET /api/cron/no-shows
 */
export async function releaseNoShows() {
  const { date, minutes } = istParts(), grace = lateMin();
  const open: any[] = await Booking.find({ date, status: "confirmed", checkedInCount: { $not: { $gt: 0 } }, seatsReleasedAt: { $exists: false } }).limit(2000).lean();
  let tickets = 0, seats = 0;
  for (const b of open) {
    if (minutes <= toMin(b.end) + grace) continue;
    const claim = await Booking.updateOne({ _id: b._id, status: "confirmed", checkedInCount: { $not: { $gt: 0 } }, seatsReleasedAt: { $exists: false } },
      { $set: { seatsReleasedAt: new Date() }, $push: { history: { at: new Date(), event: "no_show_released", by: "system", note: `Nobody entered by ${b.end} plus ${grace} min; ${b.quantity} seat(s) given back` } } });
    if (!claim.modifiedCount) continue;
    await TimeSlot.updateOne({ _id: b.slot, booked: { $gte: b.quantity } }, { $inc: { booked: -b.quantity } });
    tickets++; seats += b.quantity;
  }
  return { checked: open.length, tickets, seats };
}
