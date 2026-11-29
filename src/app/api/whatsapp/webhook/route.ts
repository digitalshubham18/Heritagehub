import crypto from "crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Booking } from "@/models";
import { sendWhatsAppText } from "@/lib/notify";
import { visitDayContent } from "@/lib/visit-day";
import { addDays, todayIST } from "@/lib/utils";

/**
 * Free "get my guidelines" flow. The visitor taps the WhatsApp link in their reminder or on their ticket, which opens a chat with your business number
 * with the text "Guidelines HH-AB12-CD34" already typed. When they press send, this webhook receives it and replies with their slot, entry window and the
 * site's guidelines. A reply inside the 24-hour window the visitor just opened is a free-form message: free, within Meta's monthly free allowance.
 * Set the webhook URL in Meta (WhatsApp > Configuration) to https://YOUR-SITE/api/whatsapp/webhook with the verify token WHATSAPP_VERIFY_TOKEN.
 */
export async function GET(req: Request) {
  const u = new URL(req.url), want = process.env.WHATSAPP_VERIFY_TOKEN;
  if (want && u.searchParams.get("hub.mode") === "subscribe" && u.searchParams.get("hub.verify_token") === want) return new NextResponse(u.searchParams.get("hub.challenge") || "", { status: 200 });
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

const last10 = (p?: string) => String(p || "").replace(/\D/g, "").slice(-10);
function signedOk(raw: string, sig: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !sig?.startsWith("sha256=")) return false;
  const mac = crypto.createHmac("sha256", secret).update(raw).digest("hex"), a = Buffer.from(mac), b = Buffer.from(sig.slice(7));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!signedOk(raw, req.headers.get("x-hub-signature-256"))) return NextResponse.json({ error: "Bad signature" }, { status: 401 });
  await connectDB();
  let evt: any; try { evt = JSON.parse(raw); } catch { return NextResponse.json({ ok: true }); }
  const today = todayIST(), dates = [today, addDays(today, 1)];
  for (const e of evt.entry || []) for (const c of e.changes || []) for (const m of c.value?.messages || []) {
    if (m.type !== "text") continue;
    const from = String(m.from), body = String(m.text?.body || "");
    const ref = body.match(/\bHH-[A-Z0-9]{4}-[A-Z0-9]{4}\b/i)?.[0]?.toUpperCase();
    const list: any[] = await Booking.find({ date: { $in: dates }, status: "confirmed", ...(ref ? { reference: ref } : {}) }).limit(200).lean();
    const mine = list.filter((b) => last10(b.contact?.phone) === last10(from)).slice(0, 3);
    if (!mine.length) { await sendWhatsAppText(from, "We could not find a ticket for this number for today or tomorrow. Please reply with your booking reference (like HH-AB12-CD34), exactly as shown on your ticket, using the phone number you booked with."); continue; }
    for (const b of mine) await sendWhatsAppText(from, (await visitDayContent(b)).text);
  }
  return NextResponse.json({ ok: true });
}
export const dynamic = "force-dynamic";
