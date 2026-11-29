"use client";
import { PageHero } from "@/components/cinematic";

import { api, useApi } from "@/lib/hooks";
import { toast } from "sonner";
import { ErrorState, PageSkeleton } from "@/components/ui";
import { RequestCard } from "@/components/guide-requests";
import { todayIST } from "@/lib/utils";

/** The guide's home: requests waiting for an answer come first. Nobody else, not even the operator, can accept these. */
export default function GuideHome() {
  const me = useApi<any>("/api/guide/me"), rq = useApi<any>("/api/guide/requests");
  if (me.error) return <ErrorState message={me.error} onRetry={me.reload} />;
  if (rq.error) return <ErrorState message={rq.error} onRetry={rq.reload} />;
  if (!me.data || !rq.data) return <PageSkeleton />;
  const g = me.data.guide, s = me.data.stats, items: any[] = rq.data.items;
  const waiting = items.filter((r) => r.status === "requested" && r.date >= todayIST());
  const reload = () => { rq.reload(); me.reload(); };
  async function toggle() { try { await api("/api/guide/me", { method: "PATCH", body: { active: !g.active } }); toast.success(g.active ? "You are hidden from visitors" : "Visitors can request you again"); me.reload(); } catch (e: any) { toast.error(e.message); } }
  return (
    <div className="space-y-6">
      <PageHero tone="maroon" eyebrow="Local guide" title={<>Namaste, {g.name.split(" ")[0]}</>} sub={`Local guide at ${g.destination?.name}. Only you can accept or decline requests made to you.`}>
        <button type="button" onClick={toggle} role="switch" aria-checked={!!g.active} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm ${g.active ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-forest/25 bg-white"}`}><span className={`h-2.5 w-2.5 rounded-full ${g.active ? "bg-emerald-600" : "bg-gray-400"}`} aria-hidden />{g.active ? "Taking requests" : "Not taking requests"}</button>
      </PageHero>
      <dl className="grid grid-cols-3 gap-3 text-center sm:max-w-xl">
        {[["Waiting for you", s.pending], ["Accepted visits", s.accepted], ["Rating", s.rating ? `★ ${s.rating} (${s.ratings})` : "None yet"]].map(([k, v]) => <div key={String(k)} className="rounded-2xl border border-forest/10 bg-white p-3"><dd className="font-display text-2xl text-[#6E1423]">{v}</dd><dt className="text-xs text-ink/65">{k}</dt></div>)}
      </dl>
      <section aria-labelledby="w"><h2 id="w" className="mb-3 text-xl">New requests</h2>
        {waiting.length === 0 ? <p className="rounded-2xl border border-dashed border-forest/25 bg-white p-6 text-sm text-ink/65">No requests are waiting. When a visitor picks you from their ticket, it appears here and you get an email.</p> : <div className="space-y-3">{waiting.map((r) => <RequestCard key={r._id} r={r} onDone={reload} />)}</div>}
      </section>
    </div>
  );
}
