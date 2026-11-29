"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, useApi } from "@/lib/hooks";
import { Badge, Button, Card, Empty, ErrorState, Input, PageSkeleton } from "@/components/ui";

const inr = (m: number) => "₹" + (m / 100).toLocaleString("en-IN", { minimumFractionDigits: m % 100 ? 2 : 0 });
const TABS = [["pending", "To check"], ["verified", "Verified"], ["rejected", "Rejected"], ["all", "All"]] as const;

export default function UpiPayments() {
  const [status, setStatus] = useState<string>("pending"), [q, setQ] = useState(""), [busy, setBusy] = useState("");
  const { data, error, loading, reload } = useApi<any>(`/api/admin/upi-payments?status=${status}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
  async function act(it: any, action: "verify" | "reject") {
    let note: string | null | undefined = undefined;
    if (action === "reject") { note = window.prompt("Why are you rejecting it? (for example: no credit of this amount with this UTR). The ticket or parking will be cancelled with no refund."); if (!note) return; }
    else if (!window.confirm(`Confirm that ${inr(it.amountMinor)} with UTR ${it.utr} is in your bank account?`)) return;
    setBusy(it.id);
    try { await api(`/api/admin/upi-payments/${it.id}`, { body: { action, note: note || undefined } }); toast.success(action === "verify" ? "Marked as verified" : "Rejected and cancelled"); reload(); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(""); }
  }
  return (
    <div className="space-y-5">
      <h1 className="text-3xl">Online UPI payments</h1>
      <p className="max-w-3xl text-sm text-ink/75">Visitors who pay by scanning your QR enter the UPI reference (UTR) themselves, and the app cannot see your bank. Open your bank or UPI app, find the credit with the same UTR and amount, then press Verify. If it is not there, press Reject: the ticket or parking is cancelled, the seats or space are freed, and the visitor is told. For bulk checks against a bank statement, use <a className="underline" href="/admin/reconcile">UPI reconciliation</a>.</p>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter">
        {TABS.map(([k, l]) => <button key={k} onClick={() => setStatus(k)} aria-pressed={status === k} className={`rounded-full border px-4 py-1.5 text-sm ${status === k ? "border-forest bg-forest text-ivory" : "border-forest/25 hover:bg-forest-50"}`}>{l}</button>)}
        <Input aria-label="Search by UTR" placeholder="Search UTR" value={q} onChange={(e) => setQ(e.target.value)} className="ml-auto max-w-[14rem]" />
      </div>
      {loading ? <PageSkeleton /> : error ? <ErrorState message={error} onRetry={reload} /> : !data.items.length ? <Empty title={status === "pending" ? "Nothing to check" : "No payments here"} /> : (
        <ul className="space-y-3">{data.items.map((it: any) => (
          <li key={it.id}><Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0 space-y-0.5 text-sm">
              <p><strong className="font-display text-lg">{inr(it.amountMinor)}</strong> <span className="ml-2 font-mono">UTR {it.utr}</span> <Badge>{it.kind}</Badge></p>
              <p>{it.reference} · {it.site} · {it.date} · {it.detail}</p>
              <p className="text-ink/60">{it.visitor ? `${it.visitor.name} · ${it.visitor.phone || it.visitor.email}` : ""} · paid {new Date(it.paidAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
              {it.used && it.verification === "pending" && <p className="text-amber-800">Already used at the gate, so it cannot be rejected here.</p>}
              {it.verifyNote && <p className="text-ink/60">Note: {it.verifyNote}</p>}
            </div>
            {it.verification === "pending" ? <div className="flex gap-2"><Button size="sm" loading={busy === it.id} onClick={() => act(it, "verify")}>Verify</Button><Button size="sm" variant="outline" disabled={busy === it.id || it.used} onClick={() => act(it, "reject")}>Reject</Button></div> : <Badge>{it.verification}</Badge>}
          </Card></li>))}</ul>)}
    </div>
  );
}
