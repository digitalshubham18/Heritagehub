"use client";
import { useMemo, useState } from "react";
import { CheckCircle2, Lock, Star } from "lucide-react";
import { api, useApi } from "@/lib/hooks";
import { Card, Empty, ErrorState, PageSkeleton } from "@/components/ui";
import { ReviewForm } from "@/components/review-form";
import { fmtDate, todayIST } from "@/lib/utils";

/**
 * Visitors review the sites they have actually visited (a completed booking, or one that gate staff checked in).
 * Each visit gets ONE review, written once: unreviewed sites show the review form, reviewed sites show the submitted review, locked.
 */
export default function Reviews() {
  const b = useApi<any>("/api/bookings?mine=1"), r = useApi<any>("/api/reviews?mine=1"), d = useApi<any>("/api/destinations");
  const [pre] = useState(() => { if (typeof window === "undefined") return { site: "", rating: 0 }; const q = new URLSearchParams(window.location.search); return { site: q.get("site") || "", rating: Number(q.get("rating")) || 0 }; });
  const visited = useMemo(() => {
    const today = todayIST(), m = new Map<string, any>();
    for (const x of b.data?.items || []) if (x.status === "completed" || (x.status === "confirmed" && x.date <= today && x.checkedInCount > 0)) { const k = String(x.destination); if (!m.has(k) || m.get(k).date < x.date) m.set(k, { id: k, name: x.destinationInfo?.name, date: x.date }); }
    return [...m.values()].sort((a, c) => c.date.localeCompare(a.date));
  }, [b.data]);
  if (b.loading || r.loading) return <PageSkeleton />;
  if (b.error) return <ErrorState message={b.error} onRetry={b.reload} />;
  const mineBy = new Map<string, any>((r.data?.items || []).map((x: any) => [x.destination, x]));
  const site = (id: string) => (d.data?.items || []).find((x: any) => String(x._id) === id);
  const todo = visited.filter((v) => !mineBy.has(v.id)), done = visited.filter((v) => mineBy.has(v.id));
  const meta = (v: any) => { const s = site(v.id); return { name: v.name || s?.name || "this site", slug: s?.slug, type: s?.type, photo: s?.image, place: s ? [s.city, s.state].filter(Boolean).join(", ") : undefined }; };
  return (
    <div className="space-y-8">
      <div><h1 className="text-3xl">My reviews</h1><p className="mt-1 text-ink/75">Help other visitors plan. You can review each site you have visited once; a review can't be edited after it is submitted.</p></div>
      {visited.length === 0 && <Empty title="No visits to review yet">After you check in at a site, you can rate it here.</Empty>}
      {todo.map((v) => (
        <section key={v.id} id={`site-${v.id}`} aria-label={`Review ${v.name}`}>
          <ReviewForm site={meta(v)} visitDate={v.date} initialRating={pre.site === v.id ? pre.rating : 0}
            onSubmit={async (val) => { await api("/api/reviews", { body: { destinationId: v.id, ...val } }); setTimeout(r.reload, 2500); }} />
        </section>))}
      {done.length > 0 && (
        <section aria-labelledby="sub"><h2 id="sub" className="mb-3 text-xl">Reviews you have submitted</h2>
          <div className="grid gap-4 md:grid-cols-2">{done.map((v) => { const m = mineBy.get(v.id); return (
            <Card key={v.id} className="space-y-2 p-5">
              <div className="flex items-start justify-between gap-2"><div><p className="font-medium">{v.name}</p><p className="text-sm text-ink/70">Visited {fmtDate(v.date)}</p></div><span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden />Submitted</span></div>
              <div className="flex" role="img" aria-label={`${m.rating} out of 5 stars`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`h-5 w-5 ${n <= m.rating ? "fill-[#E7A21B] text-[#C98A0C]" : "text-[#C9B99B]"}`} />)}</div>
              {m.comment && <p className="text-sm leading-relaxed text-ink/85">{m.comment}</p>}
              <p className="flex items-center gap-1.5 text-xs text-ink/60"><Lock className="h-3 w-3" aria-hidden />Can't be changed after submitting</p>
            </Card>); })}</div>
        </section>)}
    </div>
  );
}
