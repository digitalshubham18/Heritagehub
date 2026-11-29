/**
 * Email (Resend) and SMS (Twilio) delivery. Provider-agnostic at the call site: with no API keys set
 * (or NOTIFY_DISABLED=true) messages are logged to the server console instead, so local dev just works.
 */
import QRCode from "qrcode";
import { appUrl, warnIfLocalAddress } from "./app-url";
import nodemailer from "nodemailer";
import { Booking, Destination, User } from "@/models";
import { ticketCode } from "./booking";
import { DEST_FIELDS, publicTicketUrl, ticketPdfFor } from "./ticket-files";
import { guidelinesFor } from "./guidelines";
import { entryWindowText } from "./entry-window";
import { fmtDate, fmtTime, inr } from "./utils";

const APP_URL = () => appUrl();
const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const disabled = () => process.env.NOTIFY_DISABLED === "true";

/** SMTP settings (for example a Gmail account with an App Password), or null when SMTP is not configured. */
export function smtpFromEnv(env: Record<string, string | undefined> = process.env) {
  const host = env.SMTP_HOST?.trim(), user = env.SMTP_USER?.trim(), pass = env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(env.SMTP_PORT) || 465;
  return { host, port, secure: port === 465, auth: { user, pass }, from: env.SMTP_FROM?.trim() || env.EMAIL_FROM?.trim() || `HeritageHub <${user}>` };
}
export const emailConfigured = () => !!(process.env.BREVO_API_KEY || process.env.RESEND_API_KEY || smtpFromEnv());

type Mail = { to: string; subject: string; html: string; attachments?: { filename: string; content: string }[] };
export type MailTry = { provider: string; ok: boolean; error?: string };

async function viaBrevo(o: Mail, key: string): Promise<MailTry> {
  const raw = process.env.EMAIL_FROM || process.env.SMTP_FROM || "";
  const m = raw.match(/^\s*(.*?)\s*<([^>]+)>\s*$/), name = (m ? m[1] : "") || "HeritageHub", email = (m ? m[2] : raw).trim();
  if (!email) return { provider: "brevo", ok: false, error: "EMAIL_FROM is not set (it must be an address verified under Brevo > Senders)" };
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST", headers: { "api-key": key, "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({ sender: { name, email }, to: [{ email: o.to }], subject: o.subject, htmlContent: o.html, attachment: o.attachments?.map((a) => ({ name: a.filename, content: a.content })) }),
    });
    if (r.ok) return { provider: "brevo", ok: true };
    const t = await r.text(); console.error("[email] Brevo error", r.status, t);
    return { provider: "brevo", ok: false, error: `Brevo ${r.status}: ${t.slice(0, 200)}` };
  } catch (e) { return { provider: "brevo", ok: false, error: (e as Error).message }; }
}
async function viaResend(o: Mail, key: string): Promise<MailTry> {
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || "HeritageHub <onboarding@resend.dev>", to: [o.to], subject: o.subject, html: o.html, attachments: o.attachments }),
    });
    if (r.ok) return { provider: "resend", ok: true };
    const t = await r.text(); console.error("[email] Resend error", r.status, t);
    return { provider: "resend", ok: false, error: `Resend ${r.status}: ${t.slice(0, 200)}` };
  } catch (e) { return { provider: "resend", ok: false, error: (e as Error).message }; }
}
async function viaSmtp(o: Mail, smtp: NonNullable<ReturnType<typeof smtpFromEnv>>): Promise<MailTry> {
  try {
    const t = nodemailer.createTransport({ host: smtp.host, port: smtp.port, secure: smtp.secure, auth: smtp.auth, connectionTimeout: 10_000, socketTimeout: 15_000 });
    await t.sendMail({ from: smtp.from, to: o.to, subject: o.subject, html: o.html, attachments: o.attachments?.map((a) => ({ filename: a.filename, content: a.content, encoding: "base64" })) });
    return { provider: "smtp", ok: true };
  } catch (e) { console.error("[email] SMTP error", (e as Error).message); return { provider: "smtp", ok: false, error: (e as Error).message }; }
}

/**
 * Sends one email and reports what happened. Providers are tried in this order and the next one is used when one fails, so a wrong Brevo key or an
 * unverified Brevo sender no longer loses the email while SMTP (for example Gmail with an App Password) is set up and working:
 * Brevo (BREVO_API_KEY), Resend (RESEND_API_KEY), SMTP (SMTP_*).
 */
export async function sendEmailDetailed(o: Mail): Promise<{ ok: boolean; provider?: string; tried: MailTry[] }> {
  if (disabled()) return { ok: false, tried: [{ provider: "none", ok: false, error: "NOTIFY_DISABLED=true" }] };
  const tried: MailTry[] = [];
  const brevo = process.env.BREVO_API_KEY?.trim(), resend = process.env.RESEND_API_KEY?.trim(), smtp = smtpFromEnv();
  const steps: (() => Promise<MailTry>)[] = [];
  if (brevo) steps.push(() => viaBrevo(o, brevo));
  if (resend) steps.push(() => viaResend(o, resend));
  if (smtp) steps.push(() => viaSmtp(o, smtp));
  for (const run of steps) { const r = await run(); tried.push(r); if (r.ok) return { ok: true, provider: r.provider, tried }; }
  if (!steps.length) console.log(`[email:dev] NOT SENT (no BREVO_API_KEY, RESEND_API_KEY or SMTP_* set) to=${o.to} subject="${o.subject}"`);
  return { ok: false, tried };
}
/** Sends one email. Returns true only when a provider accepted the message. */
export async function sendEmail(o: Mail) { return (await sendEmailDetailed(o)).ok; }

export const normalizePhone = (p?: string) => { const d = (p || "").replace(/[^\d+]/g, ""); return d.startsWith("+") ? d : d.length === 10 ? `+91${d}` : d.length > 10 ? `+${d}` : ""; };
export async function sendSms(to: string | undefined, body: string) {
  const num = normalizePhone(to);
  if (disabled() || !num) return false;
  const sid = process.env.TWILIO_ACCOUNT_SID, token = process.env.TWILIO_AUTH_TOKEN, from = process.env.TWILIO_FROM;
  if (!sid || !token || !from) { console.log(`[sms:dev] to=${num} "${body}"`); return false; }
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST", headers: { Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ To: num, From: from, Body: body }),
  });
  if (!r.ok) console.error("[sms] Twilio error", r.status, await r.text());
  return r.ok;
}

/**
 * WhatsApp message to a visitor. Two providers, tried in this order:
 *  1. Meta WhatsApp Cloud API (WHATSAPP_TOKEN + WHATSAPP_PHONE_ID + WHATSAPP_TEMPLATE): sends your approved template; `vars` fill {{1}}, {{2}}...
 *  2. Twilio WhatsApp (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM like whatsapp:+14155238886): free text (sandbox/24-hour window)
 *     or, for a business-initiated message, TWILIO_WHATSAPP_CONTENT_SID with the same `vars`.
 * Business-initiated WhatsApp messages need a template approved by WhatsApp. Returns true only when the provider accepted it.
 */
export async function sendWhatsApp(to: string | undefined, o: { vars: string[]; text: string }) {
  const num = normalizePhone(to).replace(/^\+/, "");
  if (disabled() || !num) return false;
  const clean = (v: string) => v.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim().slice(0, 900); // template variables cannot contain line breaks
  const token = process.env.WHATSAPP_TOKEN, phoneId = process.env.WHATSAPP_PHONE_ID, tpl = process.env.WHATSAPP_TEMPLATE;
  if (token && phoneId && tpl) {
    try {
      const r = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
        method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", to: num, type: "template", template: { name: tpl, language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" }, components: [{ type: "body", parameters: o.vars.map((v) => ({ type: "text", text: clean(v) })) }] } }),
      });
      if (r.ok) return true;
      console.error("[whatsapp] Meta error", r.status, await r.text());
    } catch (e) { console.error("[whatsapp] Meta error", (e as Error).message); }
  }
  const sid = process.env.TWILIO_ACCOUNT_SID, tw = process.env.TWILIO_AUTH_TOKEN, from = process.env.TWILIO_WHATSAPP_FROM;
  if (sid && tw && from) {
    try {
      const content = process.env.TWILIO_WHATSAPP_CONTENT_SID;
      const body = new URLSearchParams({ To: `whatsapp:+${num}`, From: from.startsWith("whatsapp:") ? from : `whatsapp:${from}` });
      if (content) { body.set("ContentSid", content); body.set("ContentVariables", JSON.stringify(Object.fromEntries(o.vars.map((v, i) => [String(i + 1), clean(v)])))); } else body.set("Body", o.text);
      const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, { method: "POST", headers: { Authorization: "Basic " + Buffer.from(`${sid}:${tw}`).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" }, body });
      if (r.ok) return true;
      console.error("[whatsapp] Twilio error", r.status, await r.text());
    } catch (e) { console.error("[whatsapp] Twilio error", (e as Error).message); }
  }
  if (!(token && phoneId && tpl) && !(sid && tw && from)) console.log(`[whatsapp:dev] NOT SENT (no WhatsApp provider set) to=+${num} "${o.text.slice(0, 120)}"`);
  return false;
}

/** Free-form WhatsApp reply. Only works inside the 24-hour window that opens when the visitor messages the business number (those replies are free, within Meta's monthly free allowance). */
export async function sendWhatsAppText(toDigits: string, text: string) {
  const token = process.env.WHATSAPP_TOKEN, phoneId = process.env.WHATSAPP_PHONE_ID;
  if (disabled() || !token || !phoneId) { console.log(`[whatsapp:dev] reply NOT SENT to=${toDigits} "${text.slice(0, 100)}"`); return false; }
  try {
    const r = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to: toDigits, type: "text", text: { body: text.slice(0, 4000), preview_url: false } }) });
    if (!r.ok) console.error("[whatsapp] reply error", r.status, await r.text());
    return r.ok;
  } catch (e) { console.error("[whatsapp] reply error", (e as Error).message); return false; }
}
/** wa.me link that opens WhatsApp to the business number with a ready-typed message, or null when no number is set. */
export const whatsappLink = (text: string) => { const n = (process.env.WHATSAPP_BUSINESS_NUMBER || "").replace(/\D/g, ""); return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : null; };
/**
 * "Get my guidelines on WhatsApp" link for a ticket. It always works, whatever is set up:
 *  - With WHATSAPP_BUSINESS_NUMBER and the webhook configured, it opens a chat with your business number with "Guidelines HH-XXXX-XXXX" typed in;
 *    pressing send makes the server reply with the guidelines.
 *  - Otherwise it opens WhatsApp on the visitor's own number with the full guide already typed in. They press send once and the guide is saved in
 *    their chat ("Message yourself"), free and with no setup. If the phone number is missing it opens WhatsApp's contact picker instead.
 */
export function guidelinesWhatsAppLink(ref: string, guideText: string, visitorPhone?: string) {
  const biz = whatsappLink(`Guidelines ${ref}`);
  if (biz && process.env.WHATSAPP_VERIFY_TOKEN && process.env.WHATSAPP_APP_SECRET && process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID) return biz;
  const own = normalizePhone(visitorPhone).replace(/^\+/, "");
  // Keep the address short enough for every phone and browser: drop numbered guideline lines from the end until it fits.
  const lines = guideText.split("\n"); let text = guideText;
  while (encodeURIComponent(text).length > 1800 && lines.length > 8) { let i = -1; for (let k = lines.length - 1; k >= 0; k--) if (/^\d+\. /.test(lines[k])) { i = k; break; } if (i < 0) break; lines.splice(i, 1); text = lines.join("\n"); }
  return `https://wa.me/${own}?text=${encodeURIComponent(text)}`;
}

const shell = (title: string, inner: string) => `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;color:#26261F"><h1 style="font-family:Georgia,serif;color:#1F4D3A">${esc(title)}</h1>${inner}<p style="font-size:12px;color:#777">HeritageHub prototype: sample data, simulated or test payments unless configured otherwise.</p></div>`;

/**
 * Emails the ticket (QR attached) to the address the visitor chose, and texts them. Email and SMS go out at the same time.
 * The result is saved on the booking (`ticketEmail`) so the visitor can see where it went and resend it. Never throws.
 */
export async function notifyBookingConfirmed(b: any): Promise<{ sent: boolean; to?: string }> {
  try {
    const to = String(b.contact?.email || "").trim();
    if (!to) return { sent: false };
    const dest: any = await Destination.findById(b.destination).select(DEST_FIELDS).lean();
    const pdf = await ticketPdfFor(b, dest), open = publicTicketUrl(b.reference), manage = `${appUrl()}/dashboard/tickets`;
    warnIfLocalAddress();
    const wa = await import("./visit-day").then((m) => m.visitDayContent(b)).then((c) => guidelinesWhatsAppLink(b.reference, c.text, b.contact?.phone)).catch(() => null);
    const btn = (href: string, label: string, solid: boolean) => `<a href="${href}" style="display:inline-block;margin:4px 6px 4px 0;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600;${solid ? "background:#6E1423;color:#F7EAC9" : "border:1px solid #6E1423;color:#6E1423"}">${label}</a>`;
    const html = `<div style="font-family:system-ui,Segoe UI,sans-serif;max-width:600px;margin:auto;color:#26261F;background:#fff">
      <div style="background:#6E1423;color:#F7EAC9;padding:20px 24px;border-radius:14px 14px 0 0"><div style="font-family:Georgia,serif;font-size:22px">HeritageHub</div><div style="font-size:13px;opacity:.85">Your entry ticket is confirmed</div></div>
      <div style="border:2px solid #D9A441;border-top:0;border-radius:0 0 14px 14px;padding:22px 24px;background:#F7EAC9">
        <div style="font-family:Georgia,serif;font-size:28px;color:#6E1423;line-height:1.15">${esc(dest.name)}</div><div style="color:#555;margin-bottom:14px">${esc([dest.city, dest.state].filter(Boolean).join(", "))}</div>
        <table style="width:100%;border-collapse:collapse;font-size:14px"><tr><td style="padding:6px 0;color:#777">Date</td><td style="padding:6px 0"><b>${esc(fmtDate(b.date))}</b></td></tr><tr><td style="padding:6px 0;color:#777">Slot</td><td style="padding:6px 0"><b>${esc(fmtTime(b.start))} to ${esc(fmtTime(b.end))}</b></td></tr>
        <tr><td style="padding:6px 0;color:#777">Visitors</td><td style="padding:6px 0"><b>${b.quantity}</b></td></tr><tr><td style="padding:6px 0;color:#777">Booking</td><td style="padding:6px 0;font-family:monospace;font-size:16px"><b>${esc(b.reference)}</b></td></tr><tr><td style="padding:6px 0;color:#777">Total paid</td><td style="padding:6px 0"><b>${esc(inr(b.totalMinor))}</b></td></tr></table>
        <p style="background:#1F4D3A;color:#fff;border-radius:8px;padding:10px 14px;font-weight:600;margin:14px 0">${esc(entryWindowText(b.start, b.end))}</p>
        <p style="margin:16px 0 8px">${btn(open, "Open my ticket", true)}${btn(manage, "Manage booking", false)}${wa ? `<a href="${wa}" style="display:inline-block;margin:4px 6px 4px 0;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600;background:#1F8F4D;color:#fff">Get my guidelines on WhatsApp</a>` : ""}</p>
        <p style="font-size:13px;color:#555;margin:0 0 16px">The PDF attached to this email has your ticket with the QR code, plus the full visit guidelines. Scanning the QR with your phone camera opens your ticket page, and the gate staff scan the same QR.</p>
        <div style="font-family:Georgia,serif;font-size:18px;color:#6E1423;border-bottom:1px solid #D9A441;padding-bottom:4px;margin-bottom:8px">Visit guidelines</div>
        <ul style="padding-left:18px;margin:0 0 12px;font-size:14px;line-height:1.55">${guidelinesFor(dest).map((g: string) => `<li>${esc(g)}</li>`).join("")}</ul>
        <p style="font-size:12px;color:#777;margin:12px 0 0">One entry per visitor. You can change your slot once, free, from your ticket page until it starts. If you did not make this booking, ignore this email.</p></div></div>`;
    const [sent] = await Promise.all([
      sendEmail({ to, subject: `Your ticket: ${dest.name}, ${fmtDate(b.date)}`, html, attachments: [{ filename: `ticket-${b.reference}.pdf`, content: pdf.toString("base64") }] }).catch((e) => { console.error("[email] failed", e); return false; }),
      sendSms(b.contact.phone, `HeritageHub: ${dest.name} ${b.date} ${b.start}. Ref ${b.reference}. Your ticket: ${open}`).catch(() => false),
    ]);
    await Booking.updateOne({ _id: b._id }, { ticketEmail: { to, ok: sent, at: new Date() } }).catch(() => undefined);
    return { sent, to };
  } catch (e) { console.error("[notify] booking confirmed failed", e); return { sent: false }; }
}

export async function notifyCancelled(b: any, refundMinor: number) {
  try {
    if (!b.contact?.email) return;
    const dest: any = await Destination.findById(b.destination).select("name").lean();
    await sendEmail({ to: b.contact.email, subject: `Booking cancelled: ${b.reference}`, html: shell("Booking cancelled", `<p>${esc(dest.name)} on ${esc(fmtDate(b.date))} (${esc(b.reference)}) has been cancelled${b.cancelledBy?.role && b.cancelledBy.role !== "tourist" ? " by the site" : ""}.</p>${b.cancelledBy?.role && b.cancelledBy.role !== "tourist" && b.cancelReason ? `<p><strong>Reason:</strong> ${esc(b.cancelReason)}</p>` : ""}<p>${refundMinor > 0 ? `A refund of <strong>${esc(inr(refundMinor))}</strong> has been initiated.` : "No refund applies under this site's policy."}</p>`) });
    await sendSms(b.contact.phone, `HeritageHub: booking ${b.reference} cancelled${b.cancelledBy?.role && b.cancelledBy.role !== "tourist" ? " by the site" : ""}.${b.cancelledBy?.role && b.cancelledBy.role !== "tourist" && b.cancelReason ? ` Reason: ${String(b.cancelReason).slice(0, 80)}.` : ""}${refundMinor > 0 ? ` Refund ${inr(refundMinor)} initiated.` : ""}`);
  } catch (e) { console.error("[notify] cancel failed", e); }
}

export async function notifyWaitlist(w: any, slot: any) {
  try {
    const [user, dest]: any[] = await Promise.all([User.findById(w.user).lean(), Destination.findById(w.destination).select("name slug").lean()]);
    if (!user || !dest) return;
    const link = `${APP_URL()}/destinations/${dest.slug}?date=${slot.date}`;
    await sendEmail({ to: user.email, subject: `Seats opened up: ${dest.name}`, html: shell("Seats are available", `<p>${w.quantity} seat(s) you wanted at <strong>${esc(dest.name)}</strong> on ${esc(fmtDate(slot.date))}, ${esc(fmtTime(slot.start))} are open again.</p><p>Seats go to whoever books first.</p><p><a href="${link}">Book now</a></p>`) });
    await sendSms(user.phone, `HeritageHub: seats opened at ${dest.name} ${slot.date} ${slot.start}. Book fast: ${link}`);
  } catch (e) { console.error("[notify] waitlist failed", e); }
}

export async function notifyPassPurchased(pass: any, user: any) {
  try {
    if (!user?.email) return;
    const { passCode } = await import("./passes");
    const png = await QRCode.toBuffer(passCode(pass.reference), { margin: 1, width: 360, color: { dark: "#173B2C", light: "#FFFFFF" } });
    await sendEmail({ to: user.email, subject: `Your season pass: ${pass.reference}`, html: shell("Your season pass is ready", `<p><strong>${esc(pass.holderName)}</strong><br>Valid ${esc(pass.validFrom)} to ${esc(pass.validTo)} at ${esc(pass.destinationNames.join(", "))}</p><p>Reference <strong style="font-family:monospace">${esc(pass.reference)}</strong>. Show the attached QR at the gate.</p><p><a href="${APP_URL()}/dashboard/passes">Open my passes</a></p>`), attachments: [{ filename: `pass-${pass.reference}.png`, content: png.toString("base64") }] });
  } catch (e) { console.error("[notify] pass failed", e); }
}

export async function notifyGroupDecision(req: any, user: any, dest: any, opts: { approved: boolean; bookingId?: string; note?: string; total?: string; holdHours?: number }) {
  try {
    if (!user?.email) return;
    const body = opts.approved
      ? `<p>Your group visit to <strong>${esc(dest.name)}</strong> on ${esc(fmtDate(req.date))} for ${req.size} people is approved.</p>${opts.total ? `<p>Total to pay: <strong>${esc(opts.total)}</strong>${req.discountPct ? ` (includes a ${req.discountPct}% concession)` : ""}.</p>` : ""}<p>Please pay within ${opts.holdHours || 48} hours to confirm: <a href="${APP_URL()}/checkout/${opts.bookingId}">Pay now</a></p>${opts.note ? `<p>Note from the site: ${esc(opts.note)}</p>` : ""}`
      : `<p>Sorry, your group request for <strong>${esc(dest.name)}</strong> on ${esc(fmtDate(req.date))} couldn't be accepted.</p>${opts.note ? `<p>${esc(opts.note)}</p>` : ""}<p>You're welcome to send a new request for another date.</p>`;
    await sendEmail({ to: user.email, subject: opts.approved ? `Group visit approved: ${dest.name}` : `Group request update: ${dest.name}`, html: shell(opts.approved ? "Group visit approved" : "Group request update", body) });
  } catch (e) { console.error("[notify] group failed", e); }
}
