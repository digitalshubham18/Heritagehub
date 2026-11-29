import QRCode from "qrcode";
import { handle, ok, ApiError } from "@/lib/api";
import { Booking, Destination } from "@/models";
import { parseCode } from "@/lib/booking";
import { entryWindowText } from "@/lib/entry-window";
import { guidelinesFor, isUnesco } from "@/lib/guidelines";
import { DEST_FIELDS, ticketQrValue } from "@/lib/ticket-files";
import { withPhotosAndCredits } from "@/lib/site-photos";
import { visitDayContent } from "@/lib/visit-day";
import { guidelinesWhatsAppLink } from "@/lib/notify";

/**
 * The ticket page that the email's "Open my ticket" button opens. The signed QR code in the address is the key, so no sign-in is needed (like holding
 * the ticket). It shows the same ticket as the website but never the visitor's name, phone, email or payment details.
 */
export const GET = handle(async (_req, { params }) => {
  const parsed = parseCode(decodeURIComponent(params.code));
  if (!parsed?.signed) throw new ApiError(404, "This ticket link is not valid. Open the ticket from your account or the latest email.");
  const b: any = await Booking.findOne({ reference: parsed.ref }).lean();
  if (!b) throw new ApiError(404, "Ticket not found");
  if (!["confirmed", "completed"].includes(b.status)) throw new ApiError(410, b.status === "cancelled" ? `This booking was cancelled${b.cancelledBy?.role && b.cancelledBy.role !== "tourist" ? " by the site" : ""}, so the ticket is no longer valid.${b.cancelReason ? ` Reason: ${b.cancelReason}` : ""}` : `This booking is ${b.status}, so there is no ticket.`);
  const dest: any = await Destination.findById(b.destination).select(DEST_FIELDS).lean();
  const qr = await QRCode.toDataURL(ticketQrValue(b.reference), { margin: 1, width: 360, color: { dark: "#173B2C", light: "#FFFFFF" } });
  const photos = await withPhotosAndCredits({ slug: dest.slug, images: dest.images || [] }, 6).then((r) => r.images).catch(() => dest.images || []);
  // The guide for WhatsApp. This page is open to anyone holding the ticket link, so the link never contains the visitor's phone number: WhatsApp opens its contact picker.
  const guide = (await visitDayContent(b).catch(() => null))?.text || "";
  return ok({
    booking: { reference: b.reference, date: b.date, start: b.start, end: b.end, quantity: b.quantity, status: b.status, checkedInCount: b.checkedInCount || 0, items: (b.items || []).map((i: any) => ({ name: i.name, quantity: i.quantity })) },
    destination: { name: dest.name, city: dest.city, state: dest.state, type: dest.type, slug: dest.slug, images: photos, hours: dest.hours, unesco: isUnesco(dest) },
    qr, entryWindow: entryWindowText(b.start, b.end), guidelines: guidelinesFor(dest), hours: dest.hours?.open ? { open: dest.hours.open, close: dest.hours.close } : null,
    whatsappLink: guide ? guidelinesWhatsAppLink(b.reference, guide) : null,
  });
});
export const dynamic = "force-dynamic";
