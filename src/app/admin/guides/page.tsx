"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, useApi } from "@/lib/hooks";
import { Button, Card, ErrorState, Field, Input, PageSkeleton } from "@/components/ui";
import { fmtDate, inr } from "@/lib/utils";

export default function GuidesPage() {
  const gs = useApi<any>("/api/admin/guides"), rq = useApi<any>("/api/admin/guide-requests"), sites = useApi<any>("/api/destinations");
  const [f, setF] = useState({ destinationId: "", name: "", languages: "", bio: "", price: "", phone: "", email: "", password: "" }), [busy, setBusy] = useState(false);
  const list: any[] = sites.data?.items || sites.data?.destinations || [];
  async function add(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await api("/api/admin/guides", { body: { destinationId: f.destinationId || list[0]?._id || list[0]?.id, name: f.name, languages: f.languages.split(",").map((x) => x.trim()).filter(Boolean), bio: f.bio || undefined, priceMinor: Math.round(Number(f.price || 0) * 100), phone: f.phone || undefined, email: f.email || undefined, password: f.password || undefined } }); toast.success("Guide added"); setF({ ...f, name: "", languages: "", bio: "", price: "", phone: "", email: "", password: "" }); gs.reload(); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  async function addLogin(g: any) {
    const email = window.prompt(`Sign-in email for ${g.name}`); if (!email) return;
    const password = window.prompt("Temporary password (at least 8 characters). Share it with the guide privately."); if (!password) return;
    try { await api("/api/admin/guides", { method: "PATCH", body: { id: g._id, email, password } }); toast.success("Sign-in created. Only this guide can now accept their requests."); gs.reload(); } catch (e: any) { toast.error(e.message); }
  }
  async function toggle(g: any) { try { await api("/api/admin/guides", { method: "PATCH", body: { id: g._id, active: !g.active } }); gs.reload(); } catch (e: any) { toast.error(e.message); } }
  if (gs.error) return <ErrorState message={gs.error} onRetry={gs.reload} />;
  if (!gs.data || !rq.data) return <PageSkeleton />;
  return (
    <div className="space-y-5"><div><h1 className="text-3xl">Local guides</h1><p className="max-w-2xl text-sm text-ink/70">Guides you approve for a site. Visitors request one from their ticket. Only the guide they chose can accept or decline, from the guide's own dashboard. The fee is paid to the guide at the meeting point, so nothing passes through the platform. Check each guide's identity and licence yourself before listing them.</p></div>
      <Card className="max-w-2xl p-5"><h2 className="text-lg">Add a guide</h2>
        <form onSubmit={add} className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Site"><select value={f.destinationId} onChange={(e) => setF({ ...f, destinationId: e.target.value })} className="h-10 w-full rounded-lg border border-forest/25 bg-white px-3">{list.map((d) => <option key={d._id || d.id} value={d._id || d.id}>{d.name}</option>)}</select></Field>
          <Field label="Name"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
          <Field label="Languages" hint="Comma separated"><Input value={f.languages} onChange={(e) => setF({ ...f, languages: e.target.value })} /></Field>
          <Field label="Fee for one group (₹)"><Input type="number" min={0} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} required /></Field>
          <Field label="Phone (shown to the visitor after you accept)"><Input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="Short bio"><Input maxLength={400} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field>
          <Field label="Guide's sign-in email" hint="The guide uses this to open their own dashboard"><Input type="email" autoComplete="off" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Temporary password" hint="At least 8 characters. Share it with the guide privately"><Input type="password" autoComplete="new-password" minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Button type="submit" loading={busy}>Add guide</Button></div></form></Card>
      <Card className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><caption className="p-4 text-left font-medium">Guides</caption><thead className="bg-forest-50 text-left"><tr>{["Name", "Site", "Languages", "Fee", ""].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{gs.data.items.length === 0 ? <tr><td colSpan={5} className="p-3 text-ink/60">No guides yet.</td></tr> : gs.data.items.map((g: any) => <tr key={g._id} className="border-t border-forest/10"><td className="p-3">{g.name}{!g.active && <span className="ml-2 text-xs text-ink/50">(hidden)</span>}{g.hasLogin ? <span className="block text-xs text-ink/60">{g.loginEmail}</span> : <span className="block text-xs text-red-700">No sign-in yet. Nobody can accept requests for this guide.</span>}</td><td className="p-3">{g.destination?.name}</td><td className="p-3">{(g.languages || []).join(", ")}</td><td className="p-3">{inr(g.priceMinor)}</td><td className="p-3"><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => toggle(g)}>{g.active ? "Hide" : "Show"}</Button>{!g.hasLogin && <Button size="sm" variant="outline" onClick={() => addLogin(g)}>Add sign-in</Button>}</div></td></tr>)}</tbody></table></Card>
      <Card className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm"><caption className="p-4 text-left font-medium">Requests <span className="font-normal text-ink/60">(answered by the guide, view only here)</span></caption><thead className="bg-forest-50 text-left"><tr>{["Visit", "Visitor", "Guide", "Status"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rq.data.items.length === 0 ? <tr><td colSpan={4} className="p-3 text-ink/60">No requests yet.</td></tr> : rq.data.items.map((r: any) => <tr key={r._id} className="border-t border-forest/10 align-top"><td className="p-3">{r.destination?.name}<br /><span className="text-xs text-ink/60">{fmtDate(r.date)} {r.start}, {r.booking?.quantity} visitor(s)</span></td><td className="p-3">{r.user?.name}<br /><span className="text-xs text-ink/60">{r.note}</span></td><td className="p-3">{r.guide?.name}{r.rating ? <span className="text-xs text-amber-800"> ★ {r.rating}</span> : null}</td><td className="p-3 capitalize">{r.status}</td></tr>)}</tbody></table></Card>
    </div>
  );
}
