import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Booking, Destination } from "@/models";
import { parseCode } from "@/lib/booking";
import { DEST_FIELDS, ticketPdfFor } from "@/lib/ticket-files";

export async function GET(_req: Request, { params }: { params: { code: string } }) {
  await connectDB();
  const parsed = parseCode(decodeURIComponent(params.code));
  if (!parsed?.signed) return NextResponse.json({ error: "This ticket link is not valid" }, { status: 404 });
  const b: any = await Booking.findOne({ reference: parsed.ref }).lean();
  if (!b || !["confirmed", "completed"].includes(b.status)) return NextResponse.json({ error: "No valid ticket for this link" }, { status: 404 });
  const dest: any = await Destination.findById(b.destination).select(DEST_FIELDS).lean();
  return new NextResponse(new Uint8Array(await ticketPdfFor(b, dest)), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="ticket-${b.reference}.pdf"`, "Cache-Control": "private, no-store" } });
}
export const dynamic = "force-dynamic";
