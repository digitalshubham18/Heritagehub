"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, useApi } from "@/lib/hooks";
import { Button, Card, ErrorState, PageSkeleton } from "@/components/ui";
import { inr } from "@/lib/utils";

export default function DonationsPage() {
  const { data, error, reload } = useApi<any>("/api/admin/donations", { poll: 15000 });
  const [busy, setBusy] = useState("");

  async function decide(id: string, action: "verify" | "reject") {
    let note: string | undefined;
    if (action === "reject") {
      note = (window.prompt("Why are you rejecting it? (e.g. no credit of this amount)") || "").trim();
      if (!note) return;
    } else if (!window.confirm("Confirm only after you see this exact amount in your bank or UPI app. The donor will be emailed.")) return;
    setBusy(id);
    try {
      await api(`/api/admin/donations/${id}`, { body: { action, note } });
      toast.success(action === "verify" ? "Confirmed. The donor has been emailed." : "Rejected. The donor has been emailed.");
      reload();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(""); }
  }

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <PageSkeleton />;
  return (
    <div className="space-y-5"><div><h1 className="text-3xl">Donations</h1><p className="max-w-2xl text-sm text-ink/70">Optional gifts visitors make towards a site's upkeep after booking. A donation counts only after you check the payment in your bank/UPI app and confirm it; the donor then gets a confirmation email. They are paid separately from tickets, are not part of the GST invoice and are not refunded with a ticket. Donors receive an acknowledgement email, not a tax-exemption receipt.</p></div>
      <Card className="p-5"><p className="text-sm text-ink/60">Total received (confirmed)</p><p className="font-display text-3xl">{inr(data.totalMinor)}</p></Card>

      <Card className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm"><caption className="p-4 text-left font-medium">Waiting for confirmation ({data.pending?.length || 0})</caption><thead className="bg-forest-50 text-left"><tr>{["When", "Site", "Donor", "Amount", "UTR", "Status", "Action"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{!data.pending?.length ? <tr><td colSpan={7} className="p-3 text-ink/60">Nothing waiting.</td></tr> : data.pending.map((d: any) => <tr key={d._id} className="border-t border-forest/10"><td className="whitespace-nowrap p-3">{new Date(d.at).toLocaleString("en-IN")}</td><td className="p-3">{d.site}</td><td className="p-3">{d.name}<br /><span className="text-xs text-ink/60">{d.email}</span></td><td className="p-3 font-medium">{inr(d.amountMinor)}</td><td className="p-3 font-mono text-xs">{d.utr || "-"}</td>
          <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs ${d.status === "verifying" ? "bg-amber-50 text-amber-900" : "bg-forest-50"}`}>{d.status === "verifying" ? "Visitor says paid" : "QR shown, no UTR yet"}</span></td>
          <td className="whitespace-nowrap p-3"><div className="flex gap-2"><Button size="sm" loading={busy === d._id} onClick={() => decide(d._id, "verify")}>Confirm</Button><Button size="sm" variant="outline" disabled={busy === d._id} onClick={() => decide(d._id, "reject")}>Reject</Button></div></td></tr>)}</tbody></table></Card>

      <Card className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm"><caption className="p-4 text-left font-medium">By site</caption><thead className="bg-forest-50 text-left"><tr>{["Site", "Donations", "Total"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{data.sites.length === 0 ? <tr><td colSpan={3} className="p-3 text-ink/60">No confirmed donations yet.</td></tr> : data.sites.map((s: any) => <tr key={s.name} className="border-t border-forest/10"><td className="p-3">{s.name}</td><td className="p-3">{s.count}</td><td className="p-3">{inr(s.totalMinor)}</td></tr>)}</tbody></table></Card>
      <Card className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><caption className="p-4 text-left font-medium">Confirmed</caption><thead className="bg-forest-50 text-left"><tr>{["When", "Site", "Donor", "Amount", "Reference"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{data.items.map((d: any) => <tr key={d._id} className="border-t border-forest/10"><td className="whitespace-nowrap p-3">{new Date(d.at).toLocaleString("en-IN")}</td><td className="p-3">{d.site}</td><td className="p-3">{d.name}</td><td className="p-3">{inr(d.amountMinor)}</td><td className="p-3 font-mono text-xs">{d.ref}</td></tr>)}</tbody></table></Card>
    </div>
  );
}