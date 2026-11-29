import { handle, ok, ApiError } from "@/lib/api";
import { ticketQrValue } from "@/lib/ticket-files";
import { requireUser } from "@/lib/auth";
import { Booking, Destination } from "@/models";
import { googleWalletConfigured, googleWalletLink } from "@/lib/wallet";

/** Returns the "Add to Google Wallet" link for the ticket holder's own confirmed ticket. */
export const GET = handle(async (_req, { params }) => {
  const me = await requireUser();
  const b: any = await Booking.findById(params.id).lean();
  if (!b || String(b.user) !== String(me._id)) throw new ApiError(404, "Booking not found");
  if (b.status !== "confirmed") throw new ApiError(409, "Only a confirmed ticket can be added to a wallet");
  if (!googleWalletConfigured()) throw new ApiError(501, "Google Wallet is not set up on this site yet");
  const dest: any = await Destination.findById(b.destination).select("name city state").lean();
  return ok({ url: googleWalletLink(b, dest, ticketQrValue(b.reference)) });
});
export const dynamic = "force-dynamic";
