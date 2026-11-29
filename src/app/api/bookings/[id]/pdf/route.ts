import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { canAccessDestination, currentUser } from "@/lib/auth";
import { Booking, Destination } from "@/models";
import { DEST_FIELDS, ticketPdfFor } from "@/lib/ticket-files";

/** The ticket PDF for a signed-in visitor (or a manager of the site). */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  await connectDB();
  const me: any = await currentUser();
  if (!me) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const b: any = await Booking.findById(params.id).lean();
  if (!b || (String(b.user) !== String(me._id) && !canAccessDestination(me, b.destination))) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  if (!["confirmed", "completed"].includes(b.status)) return NextResponse.json({ error: "The ticket is available once the booking is confirmed" }, { status: 409 });
  const dest: any = await Destination.findById(b.destination).select(DEST_FIELDS).lean();
  return new NextResponse(new Uint8Array(await ticketPdfFor(b, dest)), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="ticket-${b.reference}.pdf"`, "Cache-Control": "private, no-store" } });
}
export const dynamic = "force-dynamic";
