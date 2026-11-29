import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { myGuide } from "@/lib/guide";
import { Booking, GuideRequest } from "@/models";
import { sendEmail } from "@/lib/notify";
import { fmtDate, inr, todayIST } from "@/lib/utils";

const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/**
 * The guide accepts or declines a request. Only the guide the visitor chose can do this: the request must be addressed to the Guide record that
 * belongs to the signed-in account. Operators and admins can watch requests but cannot answer for a guide.
 */
export const PATCH = handle(async (req, { params }) => {
  const me = await requireUser(["guide"]);
  const g = await myGuide(me);
  const b = z.object({ status: z.enum(["accepted", "declined"]), decisionNote: z.string().trim().max(200).optional() }).parse(await req.json());
  const r: any = await GuideRequest.findById(params.id);
  if (!r || String(r.guide) !== String(g._id)) throw new ApiError(404, "Request not found"); // someone else's request looks the same as a missing one
  if (r.status !== "requested") throw new ApiError(409, "This request was already answered or cancelled");
  if (r.date < todayIST()) throw new ApiError(409, "This visit date has passed");
  if (b.status === "accepted" && await GuideRequest.exists({ guide: g._id, _id: { $ne: r._id }, status: "accepted", date: r.date, start: r.start })) throw new ApiError(409, "You already accepted another group for this date and time");
  const done: any = await GuideRequest.findOneAndUpdate({ _id: r._id, guide: g._id, status: "requested" }, { status: b.status, decisionNote: b.decisionNote, decidedAt: new Date(), decidedBy: me._id }, { new: true });
  if (!done) throw new ApiError(409, "This request was already answered or cancelled");
  const bk: any = await Booking.findById(r.booking).select("contact reference").lean();
  if (bk?.contact?.email) await sendEmail({ to: bk.contact.email, subject: b.status === "accepted" ? `Your guide is confirmed: ${g.name}` : `Guide request update (${bk.reference})`, html: `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;color:#26261F"><h2 style="font-family:Georgia,serif;color:#6E1423">${b.status === "accepted" ? "Your guide is confirmed" : "Your guide is not available"}</h2><p>${b.status === "accepted" ? `${esc(g.name)} will meet you on ${esc(fmtDate(r.date))} for your visit (booking ${esc(bk.reference)}). Fee: <b>${esc(inr(g.priceMinor))}</b>, paid to the guide at the meeting point.${g.phone ? ` Guide's phone: <b>${esc(g.phone)}</b>.` : ""}` : `${esc(g.name)} is not available on ${esc(fmtDate(r.date))}.${b.decisionNote ? ` ${esc(b.decisionNote)}` : ""} Your ticket is unaffected. You can choose another guide from your ticket page.`}</p></div>` }).catch(() => false);
  return ok({ request: done });
});
