"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { api, useApi, useUser } from "@/lib/hooks";
import { Badge, Button, Card, Empty, ErrorState, Field, Input, Modal, PageSkeleton, Select } from "@/components/ui";

/** Every heritage site in one list. An admin can close (with a reason) or reopen any site; a site with online booking is closed for booking and gate entry too. */
export default function AdminHeritage() {
  const { user } = useUser();
  const [q, setQ] = useState(""), [dq, setDq] = useState(""), [status, setStatus] = useState(""), [state, setState] = useState(""), [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setDq(q.trim()); setPage(1); }, 250); return () => clearTimeout(t); }, [q]);
  const qs = new URLSearchParams({ ...(dq ? { q: dq } : {}), ...(status ? { status } : {}), ...(state ? { state } : {}), page: String(page), limit: "30" }).toString();
  const { data, loading, error, reload } = useApi<any>(`/api/heritage?${qs}`);
  const { data: facets } = useApi<any>("/api/heritage?limit=1&facets=1");
  const [target, setTarget] = useState<any>(null), [reason, setReason] = useState(""), [busy, setBusy] = useState(false);
  const isAdmin = user?.role === "admin";

  async function send(s: any, closed: boolean, why?: string) {
    setBusy(true);
    try {
      const r = await api<any>(`/api/admin/heritage/${s.slug}`, { method: "PATCH", body: { closed, reason: why } });
      toast.success(closed ? `${s.name} is now closed${r.upcomingBookings ? `. ${r.upcomingBookings} upcoming booking(s) still exist: use "Close a site" to cancel and refund them.` : ""}` : `${s.name} is open again`);
      setTarget(null); setReason(""); reload();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const items: any[] = data?.items || [];
  return (
    <div className="space-y-5">
      <div><h1 className="text-3xl">Heritage sites</h1>
        <p className="max-w-3xl text-sm text-ink/70">Every UNESCO and ASI site. Close a site and visitors see “Closed” with your reason everywhere. If the site sells tickets, new bookings and gate entry stop too. Reopen it at any time.</p></div>
      <Card className="grid gap-3 p-4 sm:grid-cols-3">
        <Field label="Search"><Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, city or state" /></Field>
        <Field label="Status"><Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All</option><option value="open">Open</option><option value="closed">Closed{facets?.facets ? ` (${facets.facets.closed})` : ""}</option></Select></Field>
        <Field label="State / UT"><Select value={state} onChange={(e) => { setState(e.target.value); setPage(1); }}><option value="">All of India</option>{(facets?.facets?.states || []).map((s: any) => <option key={s.name} value={s.name}>{s.name} ({s.count})</option>)}</Select></Field>
      </Card>
      {loading && !data ? <PageSkeleton /> : !items.length ? <Empty title="No heritage site matches" /> : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-forest-50 text-left"><tr><th className="p-3 font-medium">Site</th><th className="p-3 font-medium">Listing</th><th className="p-3 font-medium">Booking</th><th className="p-3 font-medium">Status</th><th className="p-3" /></tr></thead>
            <tbody>{items.map((s) => (
              <tr key={s.slug} className="border-t border-forest/10">
                <td className="p-3"><Link href={`/heritage/${s.slug}`} className="font-medium underline" target="_blank">{s.name}</Link><p className="text-xs text-ink/60">{[s.city, s.state].filter(Boolean).join(", ")}</p></td>
                <td className="p-3 text-xs">{s.categories.includes("unesco") ? "UNESCO" : "ASI"}</td>
                <td className="p-3 text-xs">{s.bookableSlug ? "Online booking" : <Link href={`/admin/destinations?heritage=${s.slug}`} className="underline">Not on sale · enable</Link>}</td>
                <td className="p-3">{s.closed ? <><Badge className="bg-red-100 text-red-900">Closed</Badge>{s.closedReason && <p className="mt-1 max-w-xs text-xs text-ink/70">{s.closedReason}</p>}</> : <Badge className="bg-emerald-100 text-emerald-900">Open</Badge>}</td>
                <td className="p-3 text-right whitespace-nowrap">
                  {(isAdmin || s.bookableSlug) && (s.closed
                    ? <Button size="sm" variant="outline" loading={busy} onClick={() => send(s, false)}>Reopen</Button>
                    : <Button size="sm" variant="danger" onClick={() => { setTarget(s); setReason(""); }}>Close site</Button>)}
                </td>
              </tr>))}</tbody>
          </table>
        </Card>
      )}
      {data?.pages > 1 && <nav aria-label="Pages" className="flex items-center justify-center gap-3"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><span className="text-sm">Page {page} of {data.pages} · {data.total.toLocaleString("en-IN")} sites</span><Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button></nav>}
      <Modal open={!!target} onClose={() => setTarget(null)} title={target ? `Close ${target.name}?` : ""}>
        {target && <div className="space-y-4">
          <p className="text-sm text-ink/75">{target.bookableSlug ? "New bookings, time slots and gate entry stop immediately. Existing bookings are kept: use “Close a site” if you also want them cancelled and refunded." : "The site is marked Closed on every page. It has no online booking, so nothing else changes."}</p>
          <Field label="Reason shown to visitors" hint="For example: closed for restoration work"><Input value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} autoFocus /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setTarget(null)}>Cancel</Button><Button variant="danger" loading={busy} disabled={reason.trim().length < 5} onClick={() => send(target, true, reason)}>Close site</Button></div>
        </div>}
      </Modal>
    </div>
  );
}
