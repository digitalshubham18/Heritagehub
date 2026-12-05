import { z } from "zod";
import { handle, ok } from "@/lib/api";
import { currentUser } from "@/lib/auth";
import { appUrl } from "@/lib/app-url";
import { sendEmail } from "@/lib/notify";
import { clientIp, limit } from "@/lib/ratelimit";
import { openTicket } from "@/lib/support";
import { User } from "@/models";

const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const schema = z.object({ name: z.string().trim().min(2), email: z.string().trim().email(), message: z.string().trim().min(10).max(1000) });

/** Every message becomes a support ticket (guests included), so it appears under Support in the admin area and replies are emailed to the sender. */
export const POST = handle(async (req) => {
  await limit("contact", [clientIp(req)], 5, 3600);
  const b = schema.parse(await req.json());
  const me = await currentUser().catch(() => null);
  const t = await openTicket({ user: me && me.role === "tourist" ? me : undefined, name: b.name, email: b.email, category: "other", subject: b.message.slice(0, 80), message: b.message });

  try { // tell the team: CONTACT_NOTIFY_EMAIL if set, otherwise the active admins
    const set = process.env.CONTACT_NOTIFY_EMAIL?.trim();
    const to: string[] = set ? [set] : ((await User.find({ role: "admin", active: true }).select("email").limit(5).lean()) as any[]).map((a) => a.email);
    for (const addr of to) await sendEmail({ to: addr, subject: `New contact message (${t.reference})`, html: `<p><b>${esc(b.name)}</b> (${esc(b.email)}) wrote:</p><blockquote>${esc(b.message)}</blockquote><p>Reply from <a href="${appUrl()}/admin/support">Admin, Support</a>. Your reply is emailed to them.</p>` });
  } catch { /* the message is already saved; a failed notice must not fail the form */ }
  try { // a receipt for the sender
    await sendEmail({ to: b.email, subject: `We received your message (${t.reference})`, html: `<p>Hello ${esc(b.name)},</p><p>Thanks for writing to HeritageHub. Your reference is <b>${esc(t.reference)}</b>. We reply by email.</p>` });
  } catch { /* ignore */ }
  return ok({ ok: true, reference: t.reference }, 201);
});

export const dynamic = "force-dynamic";