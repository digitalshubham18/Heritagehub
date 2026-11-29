import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { canAccessDestination, requireUser } from "@/lib/auth";
import { Booking } from "@/models";
import { parseCode } from "@/lib/booking";
import { recordAny } from "@/lib/scan";
import { changeSlot, nextAvailableSlot } from "@/lib/arrival";
import { entryWindowText } from "@/lib/entry-window";
import { audit } from "@/lib/audit";
import { limit } from "@/lib/ratelimit";

const schema = z.object({
  code: z.string().min(4), action: z.enum(["move", "allow"]),
  slotId: z.string().optional(), quantity: z.number().int().min(1).max(50).optional(), destinationId: z.string().optional(),
  note: z.string().trim().max(300).optional(),
});

/**
 * Gate-staff actions for a visitor who arrived outside their slot window:
 *   move  - put the whole booking on the next slot that has room (or a chosen one); the visitor then enters normally when that slot opens
 *   allow - let them in now, with a required note. Both are written to the audit log and to the booking history.
 */
export const POST = handle(async (req) => {
  const me = await requireUser(["staff", "admin", "operator"]);
  await limit("arrival", [String(me._id)], 60, 60);
  const { code, action, slotId, quantity, destinationId, note } = schema.parse(await req.json());
  const parsed = parseCode(code);
  if (!parsed) throw new ApiError(400, "Unrecognised ticket code");
  const b: any = await Booking.findOne({ reference: parsed.ref }).lean();
  if (!b) throw new ApiError(404, "No booking found for this code");
  if (!canAccessDestination(me, b.destination)) throw new ApiError(403, "This ticket is for a destination you are not assigned to");

  if (action === "move") {
    const target = slotId ? { _id: slotId } : await nextAvailableSlot(b);
    if (!target) throw new ApiError(409, "No other slot with enough seats is left today. You can still allow them in with a note.");
    const upd = await changeSlot(me, b, String(target._id), "staff");
    await audit(me, "entry.slot_move", "Booking", b._id, `${b.reference} moved from ${b.start}-${b.end} to ${upd.start}-${upd.end} at the gate${note ? `: ${note}` : ""}`);
    return ok({ moved: true, start: upd.start, end: upd.end, window: entryWindowText(upd.start, upd.end) });
  }
  if (!note || note.length < 3) throw new ApiError(400, "Write a short note saying why you are letting them in");
  const r = await recordAny(me, code, "in", { quantity, destinationId, note: `Outside-slot entry allowed by staff: ${note}`, override: true });
  await audit(me, "entry.override", "Booking", b._id, `${b.reference} admitted outside slot window ${b.start}-${b.end}: ${note}`);
  return ok({ moved: false, reference: r.reference, quantity: r.quantity, occupancy: r.occupancy });
});
export const dynamic = "force-dynamic";
