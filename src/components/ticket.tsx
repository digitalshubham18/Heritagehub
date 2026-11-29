"use client";
import { useEffect, useId, useState } from "react";
import { SlotChange } from "./slot-change";
import { RefundTimeline } from "./refund-timeline";
import { TicketDesign } from "./ticket-design";
import { GuideAdd } from "./guide-add";
import { entryWindowText } from "@/lib/entry-window";
import { CalendarPlus, CarFront, Download, Printer, Receipt, Send } from "lucide-react";
import { TransferDialog } from "./transfer-dialog";
import { useI18n } from "@/lib/i18n";
import { VisitInfo } from "./visit-info";
import { toast } from "sonner";
import { Button, Input, Skeleton, StatusBadge } from "./ui";
import { api } from "@/lib/hooks";
import { HeritageArt } from "./art";
import { useApi } from "@/lib/hooks";
import { TICKET_KEY } from "@/lib/saved-tickets";
import { fmtDate, fmtTime, inr, todayIST } from "@/lib/utils";

function icsLink(b: any, x: any) {
  const z = (t: string) => new Date(`${b.date}T${t}:00+05:30`).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//HeritageHub//EN", "BEGIN:VEVENT", `UID:${b.reference}@heritagehub`, `DTSTAMP:${z("00:00")}`, `DTSTART:${z(b.start)}`, `DTEND:${z(b.end)}`,
    `SUMMARY:Visit ${x.name}`, `LOCATION:${x.location?.address || x.city}`, `DESCRIPTION:Booking ${b.reference}. Carry a valid photo ID.`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(body);
}
const TK = TICKET_KEY;
/** "1 Adult" when every ticket on the booking is an adult ticket, otherwise a plain visitor count. */
function visitorsLabel(b: any) { const items: any[] = b.items || []; return items.length > 0 && items.every((i) => /adult/i.test(i.name || "")) ? `${b.quantity} Adult${b.quantity === 1 ? "" : "s"}` : `${b.quantity} ${b.quantity === 1 ? "visitor" : "visitors"}`; }
/** Shows where the ticket was emailed and lets the visitor send it to any address (own, a friend\'s, a new one). */
function EmailTicket({ b, onSent }: { b: any; onSent?: () => void }) {
  const [email, setEmail] = useState(b.contact?.email || ""), [busy, setBusy] = useState(false), [open, setOpen] = useState(false), eid = useId();
  const te = b.ticketEmail;
  async function send() {
    setBusy(true);
    try {
      const r = await api(`/api/bookings/${b._id}/ticket-email`, { body: { email, send: true } });
      if (r.sent) { toast.success(`Ticket emailed to ${r.email}`); setOpen(false); } else toast.error("We could not send the email right now. Your ticket is still here, and the QR works at the gate.");
      onSent?.();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  return (
    <div className="no-print border-t border-forest/10 bg-white p-4 text-sm">
      <p role="status">{te?.ok ? <>Ticket emailed to <strong>{te.to}</strong>.</> : te ? <>We could not email your ticket to <strong>{te.to}</strong>.</> : <>Your ticket will be emailed to <strong>{b.contact?.email}</strong>.</>} <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="ml-1 text-terracotta underline">{te?.ok ? "Send to another email" : "Send again or change email"}</button></p>
      {open && <div className="mt-3 flex flex-wrap items-end gap-2"><div className="min-w-[14rem] flex-1"><label htmlFor={eid} className="mb-1 block text-xs text-ink/70">Email address for this ticket</label><Input id={eid} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div><Button size="sm" loading={busy} disabled={!/^\S+@\S+\.\S+$/.test(email)} onClick={send}>Send ticket</Button></div>}
    </div>
  );
}

export function TicketCard({ bookingId, preloaded }: { bookingId: string; preloaded?: any }) {
  const r = useApi<any>(preloaded ? null : `/api/bookings/${bookingId}`);
  const [saved, setSaved] = useState<any>(null);
  useEffect(() => { try { const s = localStorage.getItem(TK + bookingId); if (s) setSaved(JSON.parse(s)); } catch { /* ignore */ } }, [bookingId]);
  useEffect(() => { const d0 = r.data; if (d0?.booking && (d0.booking.status === "confirmed" || d0.booking.status === "completed") && d0.qr) { try { localStorage.setItem(TK + bookingId, JSON.stringify(d0)); } catch { /* storage full */ } } }, [r.data, bookingId]);
  const offline = !preloaded && !r.data && !!saved && !!r.error;
  const [xfer, setXfer] = useState(false);
  const { t: tr } = useI18n();
  const d = preloaded || r.data || (r.error ? saved : null);
  if (!d) return <Skeleton className="h-72" />;
  const { booking: b, destination: x, qr } = d;
  const live = b.status === "confirmed" || b.status === "completed";
  const canChangeSlot = b.status === "confirmed" && !(b.checkedInCount > 0) && (b.slotChanges || 0) < 1 && (!b.channel || b.channel === "online") && (b.date >= todayIST());
  const canTransfer = b.status === "confirmed" && (!b.channel || b.channel === "online") && !(b.checkedInCount > 0) && (b.transferCount || 0) < 2 && b.date >= todayIST();
  return (
    <article aria-label={`Ticket ${b.reference}`} className="overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-lift print:shadow-none">
      {live && qr ? (
        <TicketDesign name={x.name} place={[x.city, x.state].filter(Boolean).join(", ")} type={x.type} slug={x.slug} photo={x.images?.[0]} photos={x.images} unesco={/UNESCO/i.test(`${x.shortDescription || ""} ${x.significance || ""}`)}
          dateText={fmtDate(b.date)} startText={fmtTime(b.start)} visitorsText={visitorsLabel(b)} reference={b.reference} qr={qr} quantity={b.quantity}
          windowText={b.status === "confirmed" ? d.entryWindow || entryWindowText(b.start, b.end) : undefined} statusNote={b.status === "completed" ? "Visit completed" : undefined} />
      ) : (
      <div className="relative h-32 overflow-hidden bg-forest">
        <HeritageArt slug={x.slug || "x"} type={x.type || "monument"} variant={1} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-5 text-white"><div><p className="font-display text-2xl leading-tight">{x.name}</p><p className="text-sm text-white/80">{x.city}</p></div><StatusBadge s={b.status} /></div>
      </div>
      )}
      {offline && <p role="status" className="bg-amber-50 px-5 py-2 text-xs text-amber-900">You are offline. This is your saved copy, and the QR still works at the gate.</p>}
      <div className="sm:flex">
        <dl className="flex-1 space-y-3 p-5 text-sm">
          <div className="grid grid-cols-2 gap-3"><div><dt className="text-ink/60">Date</dt><dd className="font-display text-lg leading-tight">{fmtDate(b.date)}</dd></div><div><dt className="text-ink/60">Slot</dt><dd className="font-display text-lg leading-tight">{fmtTime(b.start)} to {fmtTime(b.end)}</dd></div></div>
          {b.status === "cancelled" && (
            <div role="alert" className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <p className="font-medium">{b.cancelledBy?.role && b.cancelledBy.role !== "tourist" ? "This booking was cancelled by the site" : "You cancelled this booking"}{b.cancelledAt ? ` on ${new Date(b.cancelledAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : ""}.</p>
              {b.cancelReason && <p><b>Reason:</b> {b.cancelReason}</p>}
              <p>{b.refundMinor > 0 ? `Refund of ${inr(b.refundMinor)} has been initiated to your original payment method.` : "No refund applies under this site's policy."}</p>
              <RefundTimeline booking={b} payments={d.payments || []} />
            </div>)}
          {live && b.status === "confirmed" && !qr && <p className="rounded-lg bg-forest-50 px-3 py-2 text-sm font-medium text-forest">{d.entryWindow || entryWindowText(b.start, b.end)}</p>}
          {live && b.status === "confirmed" && d.visitGuide && (
            <div className="no-print flex flex-wrap gap-2 text-sm">
              {d.whatsappLink && <a className="inline-flex h-9 items-center rounded-lg bg-[#1f8f4d] px-3 text-white hover:opacity-90" target="_blank" rel="noreferrer" href={d.whatsappLink}>Get my guidelines on WhatsApp</a>}
              <a className="inline-flex h-9 items-center rounded-lg border border-forest/25 px-3 hover:bg-forest/10" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(d.visitGuide)}`}>Share my visit guide on WhatsApp</a>
            </div>)}
          {live && b.status === "confirmed" && b.date >= todayIST() && <GuideAdd booking={b} slug={x.slug} />}
          {canChangeSlot && <SlotChange bookingId={b._id} onChanged={() => { setSaved(null); r.reload(); }} />}
          <div><dt className="text-ink/60">Booking reference</dt><dd className="font-mono text-xl font-semibold tracking-widest text-forest">{b.reference}</dd></div>
          <div><dt className="text-ink/60">Visitors ({b.quantity})</dt><dd>{b.visitors.map((v: any) => v.name).join(", ")}</dd></div>
          <div><dt className="text-ink/60">Tickets</dt><dd>{b.items.map((i: any) => `${i.quantity} × ${i.name}`).join("; ")}</dd></div>
          <div className="flex items-baseline justify-between border-t border-dashed border-forest/20 pt-3"><dt className="text-ink/60">Total paid</dt><dd className="font-display text-2xl">{inr(b.totalMinor)}</dd></div>
          {(b.transferCount > 0) && <div><dt className="text-ink/60">Transferred</dt><dd>{tr("tk.transferred")}</dd></div>}
          {(b.checkedInCount > 0) && <div><dt className="text-ink/60">Entry</dt><dd>{b.checkedInCount} of {b.quantity} entered{b.checkedInAt ? ` at ${new Date(b.checkedInAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}` : ""}</dd></div>}
        </dl>
        {!(live && qr) && (
        <div className="relative flex flex-col items-center justify-center gap-2 border-t border-dashed border-forest/25 bg-ivory-100/60 p-5 before:absolute before:-left-3 before:-top-3 before:h-6 before:w-6 before:rounded-full before:bg-ivory after:absolute after:-right-3 after:-top-3 after:h-6 after:w-6 after:rounded-full after:bg-ivory sm:w-64 sm:border-l sm:border-t-0 sm:before:-left-3 sm:before:-top-3 sm:after:-bottom-3 sm:after:-left-3 sm:after:right-auto sm:after:top-auto">
          {live && qr ? (<>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={qr} alt={`QR code for booking ${b.reference}`} className="h-44 w-44 rounded-xl border border-forest/15 bg-white p-1.5" /><p className="text-center text-xs text-ink/65">Show this QR at the entry gate with a valid photo ID</p></>)
            : <p className="max-w-[11rem] text-center text-sm text-ink/60">The QR ticket appears once the booking is confirmed.</p>}
        </div>
        )}
      </div>
      {live && qr && <div className="no-print flex flex-wrap gap-2 border-t border-forest/10 bg-white p-3">
        {b.invoiceNo && <a href={`/invoice/${b._id}`} className="inline-flex h-9 items-center gap-2 rounded-lg border border-forest/30 px-3 text-sm text-forest hover:bg-forest-50"><Receipt className="h-4 w-4" aria-hidden />Invoice</a>}
        <a href={icsLink(b, x)} download={`visit-${b.reference}.ics`} className="inline-flex h-9 items-center gap-2 rounded-lg border border-forest/30 px-3 text-sm text-forest hover:bg-forest-50"><CalendarPlus className="h-4 w-4" aria-hidden />Add to calendar</a>
        <a href={`/api/bookings/${b._id}/pdf`} className="inline-flex h-9 items-center gap-2 rounded-lg bg-forest px-3 text-sm text-ivory hover:bg-forest-700"><Download className="h-4 w-4" aria-hidden />Download PDF ticket</a>
        <a href={qr} download={`ticket-${b.reference}.png`} className="inline-flex h-9 items-center gap-2 rounded-lg border border-forest/30 px-3 text-sm text-forest hover:bg-forest-50"><Download className="h-4 w-4" aria-hidden />Download QR</a>
        {b.status === "confirmed" && b.date >= todayIST() && <a href={`/dashboard/parking?destination=${x.slug}&date=${b.date}&booking=${b.reference}&arrival=${b.start}`} className="inline-flex h-9 items-center gap-2 rounded-lg border border-terracotta/50 px-3 text-sm text-terracotta hover:bg-terracotta-50"><CarFront className="h-4 w-4" aria-hidden />Reserve parking</a>}
        {b.status === "confirmed" && <Button size="sm" variant="outline" className="h-9" onClick={async () => { try { const w = await api(`/api/bookings/${b._id}/wallet`); window.open(w.url, "_blank", "noopener"); } catch (e: any) { toast.error(e.message); } }}>Add to Google Wallet</Button>}
        {canTransfer && <Button size="sm" variant="outline" className="h-9" onClick={() => setXfer(true)}><Send className="h-4 w-4" aria-hidden />{tr("xf.button")}</Button>}
        <Button size="sm" variant="outline" className="h-9" onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden />Print or save as PDF</Button></div>}
      {live && b.date >= todayIST() && x.location && <details className="no-print border-t border-forest/10 bg-white p-3"><summary className="cursor-pointer text-sm font-medium text-forest">{tr("vi.ticketdetails")}</summary><div className="mt-3"><VisitInfo slug={x.slug} name={x.name} to={x.location} date={b.date} compact /></div></details>}
      {b.status === "confirmed" && (!b.channel || b.channel === "online") && b.contact?.email && <EmailTicket b={b} onSent={() => r.reload()} />}
      {canTransfer && xfer && <TransferDialog booking={b} open={xfer} onClose={() => setXfer(false)} onDone={() => r.reload()} />}
    </article>
  );
}
