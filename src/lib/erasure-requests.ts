import { ErasureRequest, User } from "@/models";
import { ApiError } from "./api";
import { audit } from "./audit";
import { sendEmail } from "./notify";
import { eraseUser, userRef } from "./privacy";

const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export async function createErasureRequest(me: any, reason?: string) {
  if (me.role !== "tourist") throw new ApiError(403, "Staff and manager accounts are closed by an administrator. Ask your manager.");
  if (await ErasureRequest.exists({ user: me._id, status: { $in: ["pending", "processing"] } })) throw new ApiError(409, "You already have a request waiting for an administrator.");
  const r: any = await ErasureRequest.create({ user: me._id, userRef: userRef(me._id), name: me.name, email: me.email, reason: reason?.trim() || undefined });
  const admins: any[] = await User.find({ role: "admin", active: true }).select("email").limit(10).lean();
  for (const a of admins) await sendEmail({ to: a.email, subject: "Account erasure request on HeritageHub", html: "<p>A visitor asked for their account to be erased. Review it under <b>Erasure requests</b> in the admin area.</p>" });
  return r;
}

export async function myErasureRequest(me: any) {
  return ErasureRequest.findOne({ user: me._id }).sort({ createdAt: -1 }).select("status reason adminNote createdAt decidedAt").lean();
}

export async function withdrawErasureRequest(me: any) {
  const r = await ErasureRequest.deleteOne({ user: me._id, status: "pending" });
  if (!r.deletedCount) throw new ApiError(404, "There is no waiting request to withdraw.");
}

/** Admin decision. Approving runs the same erasure as the visitor's own button (so open items still block it) and then clears the name and email from the request. */
export async function decideErasure(admin: any, id: string, action: "approve" | "reject", note?: string) {
  const r: any = await ErasureRequest.findOneAndUpdate({ _id: id, status: "pending" }, { $set: { status: "processing" } }, { new: true }).lean();
  if (!r) throw new ApiError(404, "That request was already handled or no longer exists.");
  try {
    if (action === "approve") {
      const target: any = await User.findById(r.user).select("role").lean();
      if (!target) throw new ApiError(404, "The account no longer exists.");
      await eraseUser(target, null); // throws 409 listing open items if there are any
    }
  } catch (e) { await ErasureRequest.updateOne({ _id: r._id }, { $set: { status: "pending" } }); throw e; }
  await ErasureRequest.updateOne({ _id: r._id }, {
    $set: { status: action === "approve" ? "completed" : "rejected", decidedBy: admin._id, decidedByName: admin.name, decidedAt: new Date(), adminNote: note?.trim() || undefined },
    $unset: { name: "", email: "", ...(action === "approve" ? { reason: "" } : {}) },
  });
  await audit(admin, action === "approve" ? "privacy.erase" : "privacy.erase_reject", "User", r.user, `${action === "approve" ? "Approved" : "Rejected"} an account erasure request (ref ${r.userRef})`);
  if (r.email) await sendEmail({
    to: r.email,
    subject: action === "approve" ? "Your HeritageHub account has been erased" : "About your account erasure request",
    html: action === "approve"
      ? `<p>Hello ${esc(r.name || "")},</p><p>As you asked, your account and personal details were erased. Payment amounts, GST and invoice numbers are kept without your details, as the law requires. This can't be undone.</p>`
      : `<p>Hello ${esc(r.name || "")},</p><p>We couldn't erase your account at this time.${note ? ` Reason: ${esc(note)}` : ""}</p><p>You can send a new request any time.</p>`,
  });
  return { status: action === "approve" ? "completed" : "rejected" };
}