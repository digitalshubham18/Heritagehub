"use client";
import { useState } from "react";
import { useApi } from "@/lib/hooks";
import { Badge, Card, Empty, ErrorState, PageSkeleton } from "@/components/ui";

const LABEL: Record<string, string> = { "entry.override": "Allowed in outside slot", "entry.slot_move": "Moved at the gate", "booking.slot_change": "Visitor changed slot" };

export default function ArrivalReportPage() {
  const [days, setDays] = useState(30);
  const { data, loading, error, reload } = useApi<any>(`/api/admin/arrival-report?days=${days}`);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl">Arrival overrides</h1>
        <p className="text-sm text-ink/70">Visitors who came outside their slot: who was let in, who was moved at the gate, and visitors' own slot changes.</p></div>
        <label className="text-sm">Period <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="ml-1 h-9 rounded-lg border border-forest/25 bg-white px-2">{[7, 30, 90].map((d) => <option key={d} value={d}>Last {d} days</option>)}</select></label></div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading || !data ? <PageSkeleton /> : (<>
        <div className="grid gap-3 sm:grid-cols-3">{[["Allowed in with a note", data.totals.allowedIn], ["Moved at the gate", data.totals.gateMoves], ["Changed by visitors", data.totals.visitorMoves]].map(([l, n]) => <Card key={l as string} className="p-4"><p className="text-sm text-ink/60">{l}</p><p className="font-display text-3xl">{n}</p></Card>)}</div>
        <Card className="overflow-x-auto"><table className="w-full min-w-[480px] text-sm"><caption className="p-3 text-left font-medium">By staff member</caption>
          <thead className="bg-forest-50 text-left"><tr>{["Staff", "Allowed in", "Moved slots", ""].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>{data.staff.length === 0 ? <tr><td colSpan={4} className="p-3 text-ink/60">No gate overrides in this period.</td></tr> : data.staff.map((s: any) => <tr key={s.id} className="border-t border-forest/10"><td className="p-3">{s.name}</td><td className="p-3">{s.allowed}</td><td className="p-3">{s.moved}</td><td className="p-3">{s.flagged && <Badge className="bg-amber-100 text-amber-900">{data.flagAt}+ overrides, worth a look</Badge>}</td></tr>)}</tbody></table></Card>
        {!data.items.length ? <Empty title="Nothing recorded in this period" /> : (
          <Card className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm"><caption className="p-3 text-left font-medium">Latest entries</caption>
            <thead className="bg-forest-50 text-left"><tr>{["When", "Who", "What", "Details"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{data.items.map((a: any) => <tr key={a._id} className="border-t border-forest/10"><td className="whitespace-nowrap p-3">{new Date(a.createdAt).toLocaleString("en-IN")}</td><td className="p-3">{a.actorName || "—"}</td><td className="p-3">{LABEL[a.action] || a.action}</td><td className="p-3">{a.summary}</td></tr>)}</tbody></table></Card>)}
      </>)}
    </div>
  );
}
