"use client";
import { BookingSteps } from "@/components/cinematic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Clock, CreditCard, Landmark, Smartphone, Timer } from "lucide-react";
import { api, useApi, useUser } from "@/lib/hooks";
import { DonateCard } from "@/components/donate-card";
import { Button, Card, ErrorState, Field, Input, PageSkeleton, useConfirm } from "@/components/ui";
import { TicketCard } from "@/components/ticket";
import { fmtDate, fmtTime, inr } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

const METHODS = [{ id: "upi", label: "UPI", icon: Smartphone }, { id: "card", label: "Card", icon: CreditCard }, { id: "netbanking", label: "Net banking", icon: Landmark }];

export default function Checkout() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { data, error, loading, reload } = useApi<any>(`/api/bookings/${bookingId}`);
  const [method, setMethod] = useState("upi");
  const [fail, setFail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [utr, setUtr] = useState("");
  const [ticketEmail, setTicketEmail] = useState(""), [emailTouched, setEmailTouched] = useState(false);
  const key = useRef(crypto.randomUUID()); // one key per payment attempt: double-clicks and retries can't double-charge
  const { confirm, dialog } = useConfirm();
  const { t } = useI18n();
  const cfg = useApi<any>("/api/payments");
  const { user } = useUser();
  const live = cfg.data?.provider === "razorpay";

  const b = data?.booking;
  // Ask where the ticket should go. Starts as the email entered when booking (or the account email), and the visitor can change it.
  const bookingEmail = b?.contact?.email as string | undefined, accountEmail = user?.email, haveBooking = !!b;
  useEffect(() => { if (haveBooking && !emailTouched) setTicketEmail(bookingEmail || accountEmail || ""); }, [haveBooking, bookingEmail, accountEmail, emailTouched]);
  const emailOk = /^\S+@\S+\.\S+$/.test(ticketEmail.trim());
  // UPI: a QR for the exact booking total, paying the owner's UPI ID. Fetched once per booking, only while pending.
  const wantQr = method === "upi" && !live && b?.status === "pending";
  const qr = useApi<any>(wantQr ? `/api/pay/checkout-qr?bookingId=${bookingId}` : null);
  useEffect(() => {
    if (!b?.holdExpiresAt || b.status !== "pending") return;
    const t = setInterval(() => setLeft(Math.max(0, Math.round((new Date(b.holdExpiresAt).getTime() - Date.now()) / 1000))), 1000);
    return () => clearInterval(t);
  }, [b?.holdExpiresAt, b?.status]);

  const verifying = b?.status === "pending" && b?.paymentStatus === "verifying";
  useEffect(() => { if (!verifying) return; const t = setInterval(reload, 15000); return () => clearInterval(t); }, [verifying, reload]); // check again until a manager confirms

  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState message={error || "Booking not found"} onRetry={reload} />;
  const x = data.destination;
  const confirmed = b.status === "confirmed" || done;
  const paid: any = (data.payments || []).filter((p: any) => p.type !== "refund" && p.status === "succeeded").slice(-1)[0];

  function loadRazorpay() {
    return new Promise<void>((res, rej) => {
      if ((window as any).Razorpay) return res();
      const sc = document.createElement("script"); sc.src = "https://checkout.razorpay.com/v1/checkout.js"; sc.onload = () => res(); sc.onerror = () => rej(new Error("Could not load Razorpay. Check your connection.")); document.body.appendChild(sc);
    });
  }
  /** Card 3-D Secure and netbanking sometimes finish in another tab or after a redirect, and the page never hears back. The server learns of the payment from Razorpay's webhook, so ask it for a short while. */
  async function settle(maxMs: number) {
    const end = Date.now() + maxMs;
    while (Date.now() < end) {
      await new Promise((r) => setTimeout(r, 3000));
      try { const nb: any = await api(`/api/bookings/${bookingId}`); if (nb.booking?.status === "confirmed") { toast.success("Payment received. Your ticket is ready."); setDone(true); reload(); return true; } } catch { /* try again */ }
    }
    return false;
  }
  async function openRazorpay(order: any) {
    await loadRazorpay();
    const rz = new (window as any).Razorpay({
      key: order.keyId, amount: order.amount, currency: order.currency, order_id: order.id, name: "HeritageHub", description: `${x.name} tickets`,
      prefill: { name: b.contact?.name, email: ticketEmail.trim() || b.contact?.email, contact: b.contact?.phone }, theme: { color: "#1F4D3A" },
      handler: async (resp: any) => {
        try { await api("/api/payments/verify", { body: resp }); toast.success("Payment received. Your ticket is ready."); setDone(true); reload(); }
        catch (e: any) { toast.info("We could not confirm the payment yet. Checking with the bank..."); if (!(await settle(30000))) { toast.error(e.message); reload(); } }
      },
      modal: { ondismiss: () => { setBusy(false); void settle(12000); }, confirm_close: true, escape: false },
      retry: { enabled: true, max_count: 3 }, timeout: 900,
    });
    rz.on("payment.failed", (r: any) => { toast.error(r?.error?.description || "Payment failed. You can try again. Card, netbanking and UPI are all available in the payment window."); key.current = crypto.randomUUID(); });
    rz.open();
  }
  async function pay() {
    if (!emailOk) { toast.error("Enter the email address where we should send your ticket"); return; }
    setBusy(true);
    try {
      if (ticketEmail.trim().toLowerCase() !== String(b.contact?.email || "").toLowerCase()) await api(`/api/bookings/${bookingId}/ticket-email`, { body: { email: ticketEmail.trim() } });
      const r = await api("/api/payments", { body: { bookingId, method, idempotencyKey: key.current, simulateFailure: live ? undefined : fail, upiRef: method === "upi" && utr ? utr : undefined } });
      if (r.requiresAction) { await openRazorpay(r.order); return; }
      if (r.verifying) { toast.info("Reference submitted. Your ticket is issued once we confirm the payment."); reload(); return; }
      toast.success("Payment received. Your ticket is ready."); setDone(true); reload(); }
    catch (e: any) { toast.error(e.message); key.current = crypto.randomUUID(); reload(); } finally { setBusy(false); }
  }
  async function cancel() {
    if (!(await confirm({ title: "Release your held seats?", body: "Your booking will be cancelled and the seats go back on sale.", confirmLabel: "Release seats", danger: true }))) return;
    try { await api(`/api/bookings/${bookingId}`, { method: "DELETE" }); toast.success("Booking released"); reload(); } catch (e: any) { toast.error(e.message); }
  }

  if (confirmed) return (
    <div className="space-y-6">
      <div className="flex items-center gap-3"><CheckCircle2 className="h-8 w-8 text-emerald-700" aria-hidden /><div><h1 className="text-3xl">Payment successful. You're booked</h1><p className="text-ink/70">Your ticket is below and saved under Tickets in your account. The email status is shown on the ticket.</p></div></div>
      {paid && (
        <Card className="grid gap-3 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4" aria-label="Payment receipt">
          <div><p className="text-ink/60">Amount paid</p><p className="font-display text-xl">{inr(paid.amountMinor)}</p></div>
          <div><p className="text-ink/60">Paid on</p><p>{new Date(paid.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p></div>
          <div><p className="text-ink/60">Method</p><p className="capitalize">{paid.method || "online"}</p></div>
          <div><p className="text-ink/60">Payment ID</p><p className="break-all font-mono text-xs">{String(paid.providerRef || paid._id).replace(/^UPI_/, "UTR ")}</p></div>
          <div><p className="text-ink/60">Booking reference</p><p className="font-mono">{b.reference}</p></div>
          <div><p className="text-ink/60">Visit</p><p>{x.name}, {fmtDate(b.date)}, {fmtTime(b.start)} to {fmtTime(b.end)}</p></div>
          <div><p className="text-ink/60">Visitors</p><p>{b.quantity}</p></div>
        </Card>)}
      <TicketCard bookingId={bookingId} />
      <DonateCard destinationId={String(b.destination)} bookingId={bookingId} siteName={x.name} name={b.contact?.name} email={b.contact?.email} />
      <Link href="/dashboard/tickets" className="inline-block text-sm text-terracotta underline">Go to my tickets</Link>
    </div>);
  if (verifying) return (
    <div className="mx-auto max-w-xl space-y-4" role="status" aria-live="polite">
      <div className="flex items-center gap-3"><Clock className="h-8 w-8 text-amber-700" aria-hidden /><h1 className="text-3xl">Checking your payment</h1></div>
      <p className="text-ink/80">We have your UPI reference. Your ticket is <b>not issued yet</b>: a manager must first see the money in the bank account. This page updates by itself, and your seats stay held meanwhile.</p>
      <p className="text-sm text-ink/60">Booking {b.reference}. If you typed the wrong reference, nothing is charged twice; ask the site's staff to help.</p>
      <Link href="/dashboard/bookings" className="inline-block text-sm text-terracotta underline">Go to my bookings</Link>
    </div>);
  if (b.status !== "pending") return (<div className="space-y-4"><h1 className="text-3xl">This booking is {b.status}</h1><p className="text-ink/70">{b.status === "expired" ? "The 10-minute payment hold ended and the seats were released." : "No payment is due."}</p><Link href={`/destinations/${x.slug}`} className="inline-block rounded-lg bg-forest px-4 py-2 text-ivory">Book again</Link></div>);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      {dialog}
      <div className="lg:col-span-2"><BookingSteps current={2} /></div>
      <div className="space-y-5">
        <h1 className="text-3xl">{t("pay.title")}</h1>
        {left !== null && <p role="timer" className={`flex items-center gap-2 text-sm ${left < 120 ? "text-red-700" : "text-ink/70"}`}><Timer className="h-4 w-4" aria-hidden />Seats held for {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>}
        <Card className="p-5">
          <Field label="Which email should we send your ticket to?" hint="Your ticket and QR code are emailed here as soon as payment succeeds. You can send it to someone else too."><Input type="email" inputMode="email" autoComplete="email" required value={ticketEmail} onChange={(e) => { setEmailTouched(true); setTicketEmail(e.target.value); }} aria-invalid={!!ticketEmail && !emailOk} /></Field>
          {!live && <fieldset className="mt-5"><legend className="mb-3 font-medium">Payment method</legend>
            <div className="grid gap-2 sm:grid-cols-3">{METHODS.map((m) => <label key={m.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${method === m.id ? "border-forest bg-forest-50 ring-1 ring-forest" : "border-forest/20"}`}><input type="radio" name="m" className="accent-forest" checked={method === m.id} onChange={() => setMethod(m.id)} /><m.icon className="h-4 w-4" aria-hidden />{m.label}</label>)}</div>
          </fieldset>}
          {live ? <p className="rounded-lg bg-forest-50 p-3 text-sm">You'll complete payment in Razorpay's secure window. HeritageHub never sees your card or bank details.</p> : <>
          {method === "upi" ? <div className="mt-4 space-y-3 rounded-xl bg-ivory-100 p-4 text-center">
            <p className="text-sm">Scan with any UPI app and pay exactly <strong className="font-display text-xl">{inr(b.totalMinor)}</strong></p>
            {qr.loading ? <div className="skeleton mx-auto h-60 w-60 rounded-xl" aria-label="Preparing QR" /> : qr.error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{qr.error}</p> : qr.data && <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr.data.qr} alt={`UPI QR code for ${inr(b.totalMinor)}`} className="mx-auto h-60 w-60 rounded-xl border border-forest/15 bg-white p-2" />
              <p className="text-xs text-ink/70">Paying to <strong>{qr.data.payee.name}</strong> ({qr.data.payee.vpa})</p>
              <a href={qr.data.uri} className="inline-block text-xs text-terracotta underline">Open in a UPI app on this device</a>
              <Field label="UPI reference (UTR)" hint="Shown on your UPI app's success screen. Needed to confirm your ticket."><Input value={utr} onChange={(e) => setUtr(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} autoComplete="off" maxLength={22} /></Field></>}
          </div> : <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Test mode: this is a simulated gateway. No card or bank details are collected and no money moves.</p>}
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" className="accent-terracotta" checked={fail} onChange={(e) => setFail(e.target.checked)} />Simulate a failed payment (to test retry)</label></>}
          {b.paymentStatus === "failed" && <p role="alert" className="mt-3 text-sm text-red-700">The last payment attempt failed. You can try again while your seats are held.</p>}
          <div className="mt-5 flex flex-wrap gap-2"><Button variant="accent" size="lg" loading={busy} disabled={left === 0 || !emailOk || (method === "upi" && !live && (!!qr.error || qr.loading || (utr.length < 8 && !fail)))} onClick={pay}>{t("pay.button")} {inr(b.totalMinor)}</Button><Button variant="outline" size="lg" onClick={cancel}>{t("pay.release")}</Button></div>
        </Card>
      </div>
      <Card className="h-fit p-5 text-sm">
        <h2 className="text-lg">{x.name}</h2>
        <p className="mt-1 text-ink/70">{fmtDate(b.date)}, {fmtTime(b.start)} to {fmtTime(b.end)}</p>
        <ul className="mt-3 space-y-1">{b.items.map((i: any) => <li key={i.name} className="flex justify-between gap-2"><span>{i.quantity} × {i.name}</span><span>{inr((i.unitPriceMinor + i.unitFeeMinor) * i.quantity)}</span></li>)}</ul>
        <div className="mt-3 space-y-1 border-t border-forest/15 pt-3"><div className="flex justify-between text-ink/70"><span>Convenience fee</span><span>{inr(b.feesMinor)}</span></div><div className="flex justify-between text-ink/70"><span>GST on fee</span><span>{inr(b.taxMinor)}</span></div><div className="flex justify-between text-base font-semibold"><span>Total</span><span>{inr(b.totalMinor)}</span></div></div>
        <p className="mt-3 text-xs text-ink/60">Reference {b.reference}</p>
      </Card>
    </div>
  );
}
