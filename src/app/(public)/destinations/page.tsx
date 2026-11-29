"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LayoutGrid, List } from "lucide-react";
import { useApi } from "@/lib/hooks";
import Link from "next/link";
import { DestCard } from "@/components/dest-card";
import { HeritageCard } from "@/components/heritage-card";
import { Button, Empty, ErrorState, Field, Input, Select, Skeleton } from "@/components/ui";
import { todayIST } from "@/lib/utils";

function Explore() {
  const sp = useSearchParams();
  const [f, setF] = useState({ q: sp.get("q") || "", state: "", type: "", crowd: "", maxPrice: "", accessible: false, openNow: false, sort: "popularity", date: todayIST() });
  const [view, setView] = useState<"grid" | "list">("grid");
  // Wait for a short pause in typing before searching, so "qutub minar" is one request, not eleven.
  const [dq, setDq] = useState(f.q.trim());
  useEffect(() => { const t = setTimeout(() => setDq(f.q.trim()), 250); return () => clearTimeout(t); }, [f.q]);
  const { state: stateFilter, ...bookFilters } = f; // the state filter only applies to the heritage directory below
  const qs = new URLSearchParams(Object.entries({ ...bookFilters, q: dq, accessible: f.accessible ? "true" : "", openNow: f.openNow ? "true" : "" }).filter(([, v]) => v) as [string, string][]).toString();
  const { data, loading, error, reload } = useApi<any>(`/api/destinations?${qs}`);
  const items: any[] = data?.items || [];
  // Every heritage site (UNESCO and ASI), including the ones we do not sell tickets for yet. Bookable sites are the cards above, so they are left out here.
  // Filters that only make sense for bookable sites (price, crowd, open now, accessibility) hide this list instead of silently ignoring them.
  const bookingOnly = !!(f.maxPrice || f.crowd || f.accessible || f.openNow);
  const dirKey = JSON.stringify([dq, f.type, f.state]);
  const [pg, setPg] = useState(1);
  const [more, setMore] = useState<any[]>([]);
  useEffect(() => { setPg(1); setMore([]); }, [dirKey]);
  const dirQs = new URLSearchParams({ unbooked: "1", limit: "24", page: String(pg), ...(dq ? { q: dq } : {}), ...(f.type ? { type: f.type } : {}), ...(f.state ? { state: f.state } : {}) }).toString();
  const dir = useApi<any>(bookingOnly ? null : `/api/heritage?${dirQs}`);
  const facets = useApi<any>("/api/heritage?limit=1&facets=1");
  useEffect(() => {
    const got: any[] | undefined = dir.data?.items;
    if (!got) return;
    setMore((p) => (pg === 1 ? got : [...p, ...got.filter((n) => !p.some((x) => x.slug === n.slug))]));
  }, [dir.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirTotal: number = dir.data?.total ?? 0;
  const set = (k: string, v: any) => setF((p) => ({ ...p, [k]: v }));
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="relative isolate overflow-hidden rounded-3xl bg-forest-900 px-6 py-10 text-ivory shadow-lift sm:px-10 sm:py-14">
        <div className="bg-jali-light absolute inset-0 opacity-70" aria-hidden />
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 animate-float-slow rounded-full bg-gold/30 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 animate-float-slow rounded-full bg-terracotta/30 blur-3xl [animation-delay:-6s]" aria-hidden />
        <div className="stagger relative"><p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[.22em] text-gold"><span className="h-px w-8 bg-gold" aria-hidden />Find your next visit</p>
          <h1 className="no-bar mt-3 text-4xl sm:text-6xl">Explore <span className="text-gradient">destinations</span></h1>
          <p className="mt-3 max-w-xl text-ivory/85">Monuments, forts, temples and museums across India. Pick a place, check the crowd, book a quiet slot.</p></div>
      </header>
      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <form aria-label="Filters" onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-forest/10 bg-white p-4 lg:sticky lg:top-20 lg:self-start">
          <Field label="Search by name or location"><Input type="search" value={f.q} onChange={(e) => set("q", e.target.value)} placeholder="Taj, Jaipur, museum" /></Field>
          <Field label="Visit date"><Input type="date" min={todayIST()} value={f.date} onChange={(e) => e.target.value && set("date", e.target.value)} /></Field>
          <Field label="Type"><Select value={f.type} onChange={(e) => set("type", e.target.value)}><option value="">All types</option>{["monument", "fort", "museum", "temple", "archaeological", "palace"].map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}</Select></Field>
          <Field label="State / UT" hint="Heritage directory"><Select value={f.state} onChange={(e) => set("state", e.target.value)}><option value="">All of India</option>{(facets.data?.facets?.states || []).map((x: any) => <option key={x.name} value={x.name}>{x.name} ({x.count})</option>)}</Select></Field>
          <Field label="Maximum ticket price (₹)" hint="Lowest Indian-citizen ticket"><Input type="number" min={0} value={f.maxPrice} onChange={(e) => set("maxPrice", e.target.value)} placeholder="Any" /></Field>
          <Field label="Crowd level"><Select value={f.crowd} onChange={(e) => set("crowd", e.target.value)}><option value="">Any</option><option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option><option value="very_high">Very High</option></Select></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-forest" checked={f.accessible} onChange={(e) => set("accessible", e.target.checked)} />Accessibility information available</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-forest" checked={f.openNow} onChange={(e) => set("openNow", e.target.checked)} />Open now</label>
          <Button type="button" variant="ghost" size="sm" onClick={() => setF({ q: "", state: "", type: "", crowd: "", maxPrice: "", accessible: false, openNow: false, sort: "popularity", date: todayIST() })}>Clear filters</Button>
        </form>
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink/70" aria-live="polite">{loading ? "Loading…" : `${items.length} bookable · ${dirTotal.toLocaleString("en-IN")} more heritage site${dirTotal === 1 ? "" : "s"}`}</p>
            <div className="flex items-center gap-2">
              <label className="text-sm" htmlFor="sort">Sort by</label>
              <Select id="sort" className="w-44" value={f.sort} onChange={(e) => set("sort", e.target.value)}><option value="popularity">Popularity</option><option value="price">Price: low to high</option><option value="crowd">Crowd: quietest first</option></Select>
              <Button variant={view === "grid" ? "primary" : "outline"} size="sm" aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => setView("grid")}><LayoutGrid className="h-4 w-4" /></Button>
              <Button variant={view === "list" ? "primary" : "outline"} size="sm" aria-label="List view" aria-pressed={view === "list"} onClick={() => setView("list")}><List className="h-4 w-4" /></Button>
            </div>
          </div>
          {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <div className="grid gap-5 sm:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-72" />)}</div>
            : items.length === 0 ? <Empty title="No bookable destinations match">{dirTotal ? "None of these can be booked online yet, but they are listed below." : "Try removing a filter or searching a different city."}</Empty>
            : <div className={view === "grid" ? "grid gap-5 sm:grid-cols-2 xl:grid-cols-3" : "space-y-4"}>{items.map((d) => <DestCard key={d._id} d={d} list={view === "list"} />)}</div>}
          {!error && !loading && (
            <section aria-labelledby="dir" className="mt-10">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="dir" className="text-2xl">All heritage sites</h2>
                {!bookingOnly && <Link href={dq ? `/heritage?q=${encodeURIComponent(dq)}` : "/heritage"} className="text-sm font-medium underline">Open the directory view</Link>}
              </div>
              <p className="mt-1 text-sm text-ink/75">Every UNESCO World Heritage Site and ASI protected monument in India, with photos and facts. “Closed” sites are shut to visitors for now.</p>
              {bookingOnly ? <p className="mt-3 rounded-lg bg-sand p-3 text-sm text-ink/80">Price, crowd, accessibility and open-now filters only apply to sites with online booking, so the other heritage sites are hidden. Clear those filters to see all sites.</p>
                : dir.error ? <div className="mt-4"><ErrorState message={dir.error} onRetry={dir.reload} /></div>
                : dir.loading && !more.length ? <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-64" />)}</div>
                : more.length === 0 ? <p className="mt-3 text-sm text-ink/75">{dq || f.state || f.type ? <>No other heritage sites match. Check the spelling, or <Link href="/contact" className="underline">tell us which site is missing</Link>.</> : "No other heritage sites are listed yet."}</p>
                : <>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{more.map((h) => <HeritageCard key={h.slug} s={h} />)}</div>
                  <div className="mt-8 flex flex-col items-center gap-2">
                    <p className="text-sm text-ink/70" aria-live="polite">Showing {more.length.toLocaleString("en-IN")} of {dirTotal.toLocaleString("en-IN")}</p>
                    {more.length < dirTotal && <Button variant="outline" loading={dir.loading} onClick={() => setPg((p) => p + 1)}>Load more sites</Button>}
                  </div>
                </>}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
export default function Page() { return <Suspense><Explore /></Suspense>; }
