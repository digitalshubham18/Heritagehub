"use client";
import { useApi } from "@/lib/hooks";
import { Card, ErrorState, PageSkeleton } from "@/components/ui";
import { inr } from "@/lib/utils";

export default function DonationsPage() {
  const { data, error, reload } = useApi<any>("/api/admin/donations");
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <PageSkeleton />;
  return (
    <div className="space-y-5"><div><h1 className="text-3xl">Donations</h1><p className="max-w-2xl text-sm text-ink/70">Optional gifts visitors make towards a site's upkeep after booking. They are paid separately from tickets, are not part of the GST invoice and are not refunded with a ticket. Donors receive an acknowledgement email, not a tax-exemption receipt.</p></div>
      <Card className="p-5"><p className="text-sm text-ink/60">Total received</p><p className="font-display text-3xl">{inr(data.totalMinor)}</p></Card>
      <Card className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm"><caption className="p-4 text-left font-medium">By site</caption><thead className="bg-forest-50 text-left"><tr>{["Site", "Donations", "Total"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{data.sites.length === 0 ? <tr><td colSpan={3} className="p-3 text-ink/60">No donations yet.</td></tr> : data.sites.map((s: any) => <tr key={s.name} className="border-t border-forest/10"><td className="p-3">{s.name}</td><td className="p-3">{s.count}</td><td className="p-3">{inr(s.totalMinor)}</td></tr>)}</tbody></table></Card>
      <Card className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><caption className="p-4 text-left font-medium">Latest</caption><thead className="bg-forest-50 text-left"><tr>{["When", "Site", "Donor", "Amount", "Reference"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{data.items.map((d: any) => <tr key={d._id} className="border-t border-forest/10"><td className="whitespace-nowrap p-3">{new Date(d.at).toLocaleString("en-IN")}</td><td className="p-3">{d.site}</td><td className="p-3">{d.name}</td><td className="p-3">{inr(d.amountMinor)}</td><td className="p-3 font-mono text-xs">{d.ref}</td></tr>)}</tbody></table></Card>
    </div>
  );
}
