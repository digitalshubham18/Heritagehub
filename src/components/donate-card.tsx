"use client";
import { useState } from "react";
import { toast } from "sonner";
import { HeartHandshake } from "lucide-react";
import { api } from "@/lib/hooks";
import { Button, Card, Input } from "@/components/ui";
import { inr } from "@/lib/utils";

function loadRazorpay() {
  return new Promise<void>((res, rej) => {
    if ((window as any).Razorpay) return res();
    const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = () => res(); s.onerror = () => rej(new Error("Could not load the payment window")); document.body.appendChild(s);
  });
}

/** Optional gift towards the site's upkeep. UPI: scan QR, enter UTR, an operator confirms, then the donor is emailed. */
export function DonateCard({ destinationId, bookingId, siteName, name, email }: { destinationId: string; bookingId?: string; siteName: string; name?: string; email?: string }) {
  const [amt, setAmt] = useState(100), [custom, setCustom] = useState(""), [busy, setBusy] = useState(false);
  const [thanks, setThanks] = useState<"" | "done" | "waiting">("");
  const [upi, setUpi] = useState<any>(null), [utr, setUtr] = useState("");
  const rupees = custom ? Number(custom) : amt;

  async function give() {
    if (!(rupees >= 10)) { toast.error("The smallest donation is ₹10"); return; }
    setBusy(true);
    try {
      const r = await api("/api/donations", { body: { destinationId, bookingId, amountMinor: Math.round(rupees * 100) } });
      if (r.upi) { setUpi(r.upi); return; }
      if (!r.requiresAction) { setThanks("done"); return; }
      await loadRazorpay();
      const rz = new (window as any).Razorpay({
        key: r.order.keyId, amount: r.order.amount, currency: r.order.currency, order_id: r.order.id, name: "HeritageHub", description: `Donation: ${siteName}`, prefill: { name, email }, theme: { color: "#1F4D3A" },
        handler: async (resp: any) => { try { await api("/api/donations/verify", { body: resp }); setThanks("done"); } catch (e: any) { toast.error(e.message); } },
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.on("payment.failed", (x: any) => toast.error(x?.error?.description || "The payment failed. You were not charged for a donation."));
      rz.open();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  async function submitUtr() {
    if (utr.length < 8) { toast.error("Enter the UPI reference (UTR) from your payment app"); return; }
    setBusy(true);
    try { await api(`/api/donations/${upi.id}/utr`, { body: { utr } }); setThanks("waiting"); setUpi(null); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }

  if (thanks === "done") return <Card className="flex items-center gap-3 p-4 text-sm" role="status"><HeartHandshake className="h-6 w-6 text-terracotta" aria-hidden />Thank you for supporting {siteName}. A confirmation was emailed to you.</Card>;
  if (thanks === "waiting") return <Card className="flex items-center gap-3 p-4 text-sm" role="status"><HeartHandshake className="h-6 w-6 text-terracotta" aria-hidden />Thank you! The site operator will confirm your donation shortly. You will get a confirmation email once it is confirmed.</Card>;

  if (upi) return (
    <Card className="space-y-3 p-4 text-center">
      <h2 className="text-lg">Donate {inr(upi.amountMinor)} to {siteName}</h2>
      <p className="text-sm">Scan with any UPI app and pay exactly <strong>{inr(upi.amountMinor)}</strong></p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={upi.qr} alt={`UPI QR code for ${inr(upi.amountMinor)}`} className="mx-auto h-56 w-56 rounded-xl border border-forest/15 bg-white p-2" />
      <p className="text-xs text-ink/70">Paying to <strong>{upi.payee.name}</strong> ({upi.payee.vpa})</p>
      <a href={upi.uri} className="inline-block text-xs text-terracotta underline">Open in a UPI app on this device</a>
      <div className="mx-auto max-w-xs text-left"><label className="text-sm font-medium" htmlFor="don-utr">UPI reference (UTR)</label>
        <Input id="don-utr" value={utr} onChange={(e) => setUtr(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} autoComplete="off" maxLength={22} />
        <p className="mt-1 text-xs text-ink/60">Shown on your UPI app's success screen. The operator uses it to confirm your donation.</p></div>
      <div className="flex justify-center gap-2"><Button loading={busy} disabled={utr.length < 8} onClick={submitUtr}>I have paid</Button><Button variant="outline" onClick={() => { setUpi(null); setUtr(""); }}>Cancel</Button></div>
    </Card>
  );

  return (
    <Card className="space-y-3 p-4"><div className="flex items-center gap-2"><HeartHandshake className="h-5 w-5 text-terracotta" aria-hidden /><h2 className="text-lg">Help look after {siteName}</h2></div>
      <p className="text-sm text-ink/70">Optional. Your gift goes towards the site's upkeep. It is separate from your ticket and is not refunded with it.</p>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Donation amount">{[50, 100, 200, 500].map((v) => <button key={v} type="button" aria-pressed={!custom && amt === v} onClick={() => { setAmt(v); setCustom(""); }} className={`h-9 rounded-lg border px-3 text-sm ${!custom && amt === v ? "border-forest bg-forest text-ivory" : "border-forest/25 bg-white"}`}>₹{v}</button>)}
        <Input aria-label="Other amount in rupees" inputMode="numeric" className="w-28" placeholder="Other ₹" value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, "").slice(0, 5))} /></div>
      <Button loading={busy} onClick={give}>Donate ₹{rupees || 0}</Button></Card>
  );
}