import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Booking } from "@/models";
import { notifyBookingConfirmed, emailConfigured } from "@/lib/notify";
import { limit } from "@/lib/ratelimit";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  send: z.boolean().optional(), // for an already confirmed ticket: email it now
});

/**
 * The visitor chooses which email address receives the ticket.
 *   Before paying: saves the address on the booking; the ticket is emailed there the moment payment succeeds.
 *   After paying (send: true): saves the address and emails the ticket again, to this address.
 * Only the booking's owner can do this (a manager cannot redirect somebody else's ticket).
 */
export const POST = handle(async (req, { params }: { params: { id: string } }) => {
  const me = await requireUser();
  const b = schema.parse(await req.json());
  const bk: any = await Booking.findOne({ _id: params.id, user: me._id }).lean();
  if (!bk) throw new ApiError(404, "Booking not found");
  if (bk.status === "cancelled" || bk.status === "expired") throw new ApiError(409, `This booking is ${bk.status}`);
  const paid = bk.status === "confirmed" || bk.status === "completed";
  if (paid && b.send) await limit("ticket-email", [String(me._id), params.id], 5, 600);
  const upd: any = await Booking.findOneAndUpdate({ _id: bk._id }, { "contact.email": b.email }, { new: true }).lean();
  if (!(paid && b.send)) return ok({ saved: true, email: b.email, sent: false });
  const r = await notifyBookingConfirmed(upd);
  return ok({ saved: true, email: b.email, sent: r.sent, configured: emailConfigured() });
});
export const dynamic = "force-dynamic";
