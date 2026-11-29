"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Ticket } from "lucide-react";
import { api, useApi, useUser } from "@/lib/hooks";
import { Button, Card, Empty, Input, Modal } from "@/components/ui";
import { DestForm } from "@/components/dest-form";

/**
 * Suggested starting values for a site that is not on sale yet. They are NOT official figures: the form shows them as
 * editable placeholders and still requires the admin to confirm hours, prices and capacity before booking opens.
 */
export function suggestedDefaults(site: any) {
  const short = (site.summary || `${site.name} in ${site.city || site.state}.`).replace(/\s+/g, " ").slice(0, 297);
  return {
    name: site.name, slug: site.slug, city: site.city || site.state, state: site.state, type: site.type,
    shortDescription: short.length >= 10 ? short : `${site.name}, ${site.state}.`,
    history: site.summary || "",
    images: (site.images || []).map((i: any) => i.thumbUrl || i.url),
    location: { lat: site.location?.lat ?? 0, lng: site.location?.lng ?? 0, address: [site.city, site.state].filter(Boolean).join(", ") },
    hours: { open: "09:00", close: "17:00", closedDays: [] as number[] },
    slotDurationMin: 60, defaultSlotCapacity: 300, occupancyLimit: 1500, avgDailyVisitors: 2000,
    bookingPolicy: { maxTicketsPerBooking: 10, advanceDays: 60 },
    cancellationPolicy: { freeUntilHours: 24, lateRefundPercent: 50, noRefundHours: 2 },
    crowdThresholds: { moderate: 40, high: 70, veryHigh: 90 }, alertThresholdPct: 85,
  };
}
export const suggestedCategories = () => [
  { name: "Indian citizen", audience: "indian", priceMinor: 5000, feeMinor: 0 },
  { name: "Foreign visitor", audience: "foreign", priceMinor: 60000, feeMinor: 0 },
  { name: "Child (under 15)", audience: "child", priceMinor: 0, feeMinor: 0 },
];

/** Admin dashboard section: UNESCO sites that do not sell tickets yet. One click opens the booking form already filled in; the admin can change anything, then confirms. */
export function OpenTicketsSection() {
  const { user } = useUser();
  const [q, setQ] = useState(""), [dq, setDq] = useState("");
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const qs = new URLSearchParams({ category: "unesco", unbooked: "1", limit: "6", ...(dq ? { q: dq } : {}) }).toString();
  const { data, loading, error, reload } = useApi<any>(`/api/heritage?${qs}`);
  const [form, setForm] = useState<{ site: { slug: string; name: string }; initial: { destination: any; categories: any[] } } | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  if (user && user.role !== "admin") return null; // only admins can open ticketing from here

  async function start(slug: string) {
    setBusySlug(slug);
    try {
      const { site } = await api<any>(`/api/heritage/${slug}`);
      if (site.bookableSlug) { toast.info(`${site.name} already has online booking`); reload(); return; }
      setForm({ site: { slug: site.slug, name: site.name }, initial: { destination: suggestedDefaults(site), categories: suggestedCategories() } });
    } catch (e: any) { toast.error(e.message); } finally { setBusySlug(null); }
  }
  const items: any[] = data?.items || [];
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-lg">Open tickets for a UNESCO site</h2>
          <p className="max-w-2xl text-sm text-ink/70">Pick a site that does not sell tickets yet. Its details are filled in for you. Change anything you like, then open booking.</p></div>
        <div className="w-full sm:w-64"><Input type="search" aria-label="Search UNESCO sites" placeholder="Search a UNESCO site" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {error ? <p role="alert" className="mt-4 text-sm text-red-700">{error} <button className="underline" onClick={reload}>Try again</button></p>
        : loading && !data ? <p className="mt-4 text-sm text-ink/60">Loading sites…</p>
        : !items.length ? <div className="mt-4"><Empty title={dq ? "No UNESCO site without tickets matches" : "Every UNESCO site already sells tickets"} /></div>
        : <ul className="mt-4 divide-y divide-forest/10">{items.map((s) => (
          <li key={s.slug} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <span className="min-w-0"><span className="block truncate font-medium">{s.name}</span><span className="block truncate text-xs text-ink/60">{[s.city, s.state].filter(Boolean).join(", ")}{s.unescoYear ? ` · UNESCO ${s.unescoYear}` : ""}</span></span>
            <Button size="sm" loading={busySlug === s.slug} onClick={() => start(s.slug)}><Ticket className="h-4 w-4" aria-hidden />Open tickets</Button>
          </li>))}</ul>}
      {data?.total > items.length && <p className="mt-3 text-xs text-ink/60">Showing {items.length} of {data.total.toLocaleString("en-IN")}. Search to find a specific site.</p>}
      <Modal wide open={!!form} onClose={() => setForm(null)} title={form ? `Open tickets: ${form.site.name}` : ""}>
        {form && <div className="max-h-[75vh] overflow-y-auto pr-2"><DestForm heritage={form.site} initial={form.initial} onCancel={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} /></div>}
      </Modal>
    </Card>
  );
}
