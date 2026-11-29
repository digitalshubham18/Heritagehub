"use client";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api, useApi } from "@/lib/hooks";
import { Button, Card, Field, Input, PageSkeleton, ErrorState } from "@/components/ui";
import { inr, todayIST } from "@/lib/utils";

export default function ClosuresPage() {
  const sites = useApi<any>("/api/destinations");
  const [dest, setDest] = useState(""), [from, setFrom] = useState(todayIST()), [to, setTo] = useState(todayIST()), [reason, setReason] = useState("");
  const [pv, setPv] = useState<any>(null), [busy, setBusy] = useState(false), [done, setDone] = useState<any>(null);
  const list: any[] = useMemo(() => sites.data?.items || sites.data?.destinations || [], [sites.data]);
  useEffect(() => { if (!dest && list[0]) setDest(list[0]._id || list[0].id); }, [list, dest]);
  useEffect(() => {
    setPv(null); setDone(null);
    if (!dest || !from || !to || to < from) return;
    let live = true;
    api(`/api/admin/closures?destinationId=${dest}&from=${from}&to=${to}`).then((r) => live && setPv(r)).catch((e) => live && setPv({ error: e.message }));
    return () => { live = false; };
  }, [dest, from, to]);
  async function run() {
    setBusy(true);
    try { const r = await api("/api/admin/closures", { body: { destinationId: dest, from, to, reason } }); setDone(r); setReason(""); toast.success("Site closed. Visitors have been refunded and told why."); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  if (sites.error) return <ErrorState message={sites.error} onRetry={sites.reload} />;
  if (!sites.data) return <PageSkeleton />;
  return (
    <div className="space-y-5"><div><h1 className="text-3xl">Close a site</h1><p className="max-w-2xl text-sm text-ink/70">For maintenance, weather, an event or an emergency. One step: no new bookings, every booking for those days is cancelled and refunded in full, and each visitor is emailed your reason. Visitors who already entered are not affected.</p></div>
      <Card className="max-w-2xl space-y-4 p-5">
        <Field label="Site"><select value={dest} onChange={(e) => setDest(e.target.value)} className="h-10 w-full rounded-lg border border-forest/25 bg-white px-3">{list.map((d) => <option key={d._id || d.id} value={d._id || d.id}>{d.name}</option>)}</select></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="First closed day"><Input type="date" min={todayIST()} value={from} onChange={(e) => { setFrom(e.target.value); if (to < e.target.value) setTo(e.target.value); }} /></Field><Field label="Last closed day"><Input type="date" min={from} value={to} onChange={(e) => setTo(e.target.value)} /></Field></div>
        <Field label="Reason shown to visitors" hint="For example: closed for restoration work"><Input value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} /></Field>
        {pv?.error ? <p role="alert" className="text-sm text-red-800">{pv.error}</p> : pv && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950" role="status">This will cancel <b>{pv.confirmed}</b> paid booking(s) ({pv.visitors} visitors) and refund about <b>{inr(pv.refundMinor)}</b>, and release <b>{pv.pending}</b> unpaid one(s).</p>}
        {done && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950" role="status">Done: {done.cancelled} cancelled and refunded ({inr(done.refundMinor)}), {done.released} unpaid released{done.failed ? `, ${done.failed} could not be cancelled (check Bookings)` : ""}.</p>}
        <Button variant="danger" loading={busy} disabled={!dest || reason.trim().length < 5 || !pv || !!pv.error} onClick={run}>Close and refund</Button>
      </Card>
    </div>
  );
}
