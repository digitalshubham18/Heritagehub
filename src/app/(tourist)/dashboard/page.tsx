"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle, Bell, CarFront, CalendarCheck, Info, MapPinned, Star, Ticket, Wallet } from "lucide-react";
import { api, useApi, useUser } from "@/lib/hooks";
import { Button, Card, Empty, PageSkeleton, Stat, StatusBadge } from "@/components/ui";
import { LiveStrip, useLive } from "@/components/live";
import { WelcomeHero } from "@/components/welcome-hero";
import { SafeImg } from "@/components/media";
import { cn, fmtDate, fmtTime, inr, todayIST } from "@/lib/utils";

const SEV = { critical: "border-red-300 bg-red-50 text-red-950", warning: "border-amber-300 bg-amber-50 text-amber-950", info: "border-sky-200 bg-sky-50 text-sky-950" } as const;
const SEV_ICON = { critical: AlertTriangle, warning: AlertTriangle, info: Info } as const;

const FACTS = [
  "India has more than 40 UNESCO World Heritage Sites, from ancient caves to Mughal forts.",
  "The Taj Mahal took about two decades to build and was completed around 1653.",
  "Qutub Minar rises about 73 metres, making it one of the tallest brick minarets in the world.",
  "The Red Fort in Delhi is named for its walls of red sandstone and was built in the 17th century.",
  "Hampi's Vittala Temple is famous for its stone chariot, one of India's best-loved monuments.",
  "Amber Fort near Jaipur has a hall covered in mirror work, the Sheesh Mahal.",
  "Visiting early in your slot, away from midday heat, usually means thinner crowds and better photographs.",
];

/** Places the visitor has visited and not rated yet. A star opens the full review page with that rating filled in (a review is written once, so nothing is saved by a single tap). */
function QuickRate({ places }: { places: { id: string; name: string; date: string }[] }) {
  return (
    <section aria-labelledby="rv" className="rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5">
      <h2 id="rv" className="flex items-center gap-2 text-xl"><Star className="h-5 w-5 fill-amber-400 text-amber-500" aria-hidden />How was your visit?</h2>
      <div className="mt-3 space-y-3">{places.slice(0, 2).map((v) => (
        <div key={v.id} className="flex flex-wrap items-center justify-between gap-2"><p className="min-w-0 text-sm"><span className="font-medium">{v.name}</span><span className="block text-ink/70">Visited {fmtDate(v.date)}</span></p>
          <div role="group" aria-label={`Rate ${v.name}`} className="flex">{[1, 2, 3, 4, 5].map((n) => <Link key={n} href={`/dashboard/reviews?site=${v.id}&rating=${n}#site-${v.id}`} aria-label={`${n} star${n > 1 ? "s" : ""}: write your review`} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"><Star className="h-7 w-7 text-amber-500" /></Link>)}</div></div>))}</div>
      <Link href="/dashboard/reviews" className="mt-2 inline-block text-sm text-terracotta underline">Write a full review (one per visit)</Link>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useUser();
  const b = useApi<any>("/api/bookings?mine=1");
  const f = useApi<any>("/api/favorites");
  const w = useApi<any>("/api/waitlist");
  const alerts = useApi<any>("/api/me/alerts", { poll: 60000 });
  const res = useApi<any>("/api/parking/reservations?mine=1");
  const dests = useApi<any>("/api/destinations");
  const mineRev = useApi<any>("/api/reviews?mine=1");
  const live = useLive(null, { all: true });
  const bySlug = useMemo(() => new Map(live.items.map((x) => [x.slug, x])), [live.items]);
  async function leave(id: string) { try { await api(`/api/waitlist?id=${id}`, { method: "DELETE" }); toast.success("Removed from waitlist"); w.reload(); } catch (e: any) { toast.error(e.message); } }
  const [fact] = useState(() => FACTS[new Date().getDate() % FACTS.length]);
  if (b.loading) return <PageSkeleton />;
  const today = todayIST(), all: any[] = b.data?.items || [];
  const upcoming = all.filter((x) => x.status === "confirmed" && x.date >= today).sort((a, c) => a.date.localeCompare(c.date) || a.start.localeCompare(c.start));
  const todays = upcoming.filter((x) => x.date === today);
  const visited = new Set(all.filter((x) => x.status === "completed" || (x.status === "confirmed" && x.date < today && x.checkedInCount > 0)).map((x) => String(x.destination)));
  const spent = all.filter((x) => ["confirmed", "completed"].includes(x.status)).reduce((a, x) => a + (x.totalMinor || 0) - (x.refundMinor || 0), 0);
  const parkNext = (res.data?.items || []).filter((x: any) => x.status === "reserved");
  const parkFor = (x: any) => parkNext.find((p: any) => String(p.destination) === String(x.destination) && p.date === x.date);
  const rated = new Set<string>((mineRev.data?.items || []).map((x: any) => String(x.destination)));
  const toRate = (() => { const m = new Map<string, { id: string; name: string; date: string }>(); for (const x of all) if ((x.status === "completed" || (x.status === "confirmed" && x.checkedInCount > 0)) && x.date <= today) { const k = String(x.destination); if (!rated.has(k) && (!m.has(k) || m.get(k)!.date < x.date)) m.set(k, { id: k, name: x.destinationInfo?.name, date: x.date }); } return [...m.values()].sort((a, c) => c.date.localeCompare(a.date)); })();
  const trending: any[] = [...(dests.data?.items || [])].sort((a: any, c: any) => (c.popularity || 0) - (a.popularity || 0) || (c.rating || 0) - (a.rating || 0)).slice(0, 8);
  const slides = trending.filter((d) => d.image).slice(0, 6).map((d) => ({ slug: d.slug, name: d.name, type: d.type, image: d.image, place: [d.city, d.state].filter(Boolean).join(", ") }));
  return (
    <div className="space-y-8">
      <WelcomeHero name={user?.name?.split(" ")[0] || "traveller"} slides={slides} stamps={visited.size} visit={todays[0] ? { name: todays[0].destinationInfo?.name, date: todays[0].date, start: todays[0].start, end: todays[0].end, reference: todays[0].reference } : null} />
      {toRate.length > 0 && <QuickRate places={toRate} />}

      {(alerts.data?.items || []).length > 0 && <section aria-labelledby="al"><h2 id="al" className="flex items-center gap-2 text-xl"><Bell className="h-5 w-5 text-terracotta" aria-hidden />For you right now</h2>
        <div className="mt-3 space-y-2">{alerts.data.items.slice(0, 6).map((a: any) => { const I = SEV_ICON[a.severity as keyof typeof SEV_ICON]; return <div key={a.id} role={a.severity === "critical" ? "alert" : "note"} className={cn("flex gap-3 rounded-xl border p-3 text-sm", SEV[a.severity as keyof typeof SEV])}><I className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><div><p className="font-medium">{a.title}</p><p>{a.body}</p>{a.href && <Link href={a.href} className="mt-1 inline-block underline">Open</Link>}</div></div>; })}</div></section>}

      <section aria-label="Your travel summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Upcoming visits" value={upcoming.length} icon={CalendarCheck} /><Stat label="Places visited" value={visited.size} icon={MapPinned} sub={visited.size ? "See your passport" : "Your first stamp awaits"} />
        <Stat label="Spent on visits" value={inr(spent)} icon={Wallet} /><Stat label="Parking reserved" value={parkNext.length} icon={CarFront} />
      </section>

      {todays.length > 0 && <section aria-labelledby="td"><h2 id="td" className="text-xl">Today&apos;s visit</h2>
        <div className="mt-3 space-y-3">{todays.map((x) => { const l = bySlug.get(x.destinationInfo?.slug); const p = parkFor(x); return (
          <Card key={x._id} className="space-y-3 border-terracotta/40 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-display text-xl">{x.destinationInfo?.name}</p><p className="text-sm text-ink/75">{fmtTime(x.start)} to {fmtTime(x.end)} · {x.quantity} ticket(s) · <span className="font-mono">{x.reference}</span></p></div><Link href="/dashboard/tickets" className="inline-flex h-10 items-center gap-2 rounded-lg bg-terracotta px-4 text-sm font-medium text-white hover:bg-terracotta-600"><Ticket className="h-4 w-4" aria-hidden />Show my QR</Link></div>
            {l && <LiveStrip s={l} />}
            {p ? <p className="flex items-center gap-2 rounded-lg bg-emerald-50 p-2 text-sm text-emerald-900"><CarFront className="h-4 w-4" aria-hidden />Parking reserved: code <span className="font-mono font-semibold">{p.reference}</span> · {p.vehicleNumber}</p> : <Link href={`/dashboard/parking?destination=${x.destinationInfo?.slug}&date=${x.date}&booking=${x.reference}`} className="inline-flex items-center gap-2 text-sm text-terracotta underline"><CarFront className="h-4 w-4" aria-hidden />Still need parking? Reserve a space</Link>}</Card>); })}</div></section>}

      <section aria-labelledby="up"><h2 id="up" className="text-xl">Upcoming visits</h2>
        <div className="mt-3 space-y-3">{upcoming.filter((x) => x.date !== today).length === 0 ? (todays.length ? <p className="text-sm text-ink/60">Nothing else planned.</p> : <Empty title="No upcoming visits" action={<Link href="/destinations" className="rounded-lg bg-forest px-4 py-2 text-sm text-ivory">Find a destination</Link>}>Book a timed ticket and it will show up here with its QR code.</Empty>)
          : upcoming.filter((x) => x.date !== today).slice(0, 4).map((x) => { const p = parkFor(x); return <Card key={x._id} className="space-y-2 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{x.destinationInfo?.name}</p><p className="text-sm text-ink/70">{fmtDate(x.date)}, {fmtTime(x.start)} • {x.quantity} ticket(s)</p></div><div className="flex items-center gap-3"><StatusBadge s={x.status} /><Link href="/dashboard/tickets" className="text-sm text-terracotta underline">View ticket</Link></div></div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">{bySlug.get(x.destinationInfo?.slug) && <span className="text-ink/70">Right now: <LiveStrip s={bySlug.get(x.destinationInfo.slug)!} className="inline-flex" /></span>}{p ? <span className="text-emerald-800">Parking reserved ({p.reference})</span> : <Link href={`/dashboard/parking?destination=${x.destinationInfo?.slug}&date=${x.date}&booking=${x.reference}`} className="text-terracotta underline">Reserve parking</Link>}</div></Card>; })}</div></section>

      {w.data?.items?.length > 0 && <section aria-labelledby="wl"><h2 id="wl" className="text-xl">Waitlist</h2><div className="mt-3 space-y-3">{w.data.items.map((x: any) => <Card key={x._id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-medium">{x.destinationInfo?.name}</p><p className="text-sm text-ink/70">{fmtDate(x.date)}, {x.slotInfo && fmtTime(x.slotInfo.start)} • {x.quantity} seat(s)</p></div><div className="flex items-center gap-3">{x.status === "notified" ? <Link href={`/destinations/${x.destinationInfo?.slug}?date=${x.date}`} className="rounded-lg bg-terracotta px-3 py-1.5 text-sm text-white">Seats open: book now</Link> : <span className="text-sm text-ink/70">Waiting for seats</span>}<Button size="sm" variant="ghost" onClick={() => leave(x._id)}>Leave</Button></div></Card>)}</div></section>}

      {trending.length > 0 && <section aria-labelledby="tr"><div className="flex items-end justify-between gap-3"><h2 id="tr" className="text-xl">Popular heritage sites</h2><Link href="/destinations" className="text-sm text-terracotta underline">See all</Link></div>
        <ul className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">{trending.map((d) => (
          <li key={d._id} className="w-[68%] shrink-0 snap-start sm:w-56"><Link href={`/destinations/${d.slug}`} className="group block overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card hover:shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta">
            <div className="relative h-32 sm:h-36"><SafeImg src={d.image} alt={d.name} art={{ slug: d.slug, type: d.type }} sizes="224px" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />{d.rating > 0 && <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold"><Star className="h-3 w-3 fill-terracotta text-terracotta" aria-hidden />{Number(d.rating).toFixed(1)}</span>}</div>
            <div className="p-3"><p className="truncate font-medium">{d.name}</p><p className="truncate text-xs text-ink/70">{[d.city, d.state].filter(Boolean).join(", ")}</p></div></Link></li>))}</ul></section>}

      <aside aria-label="Did you know" className="rounded-2xl bg-forest p-5 text-ivory"><p className="text-xs uppercase tracking-widest text-ivory/70">Did you know?</p><p className="mt-1 font-display text-lg leading-snug sm:text-xl">{fact}</p></aside>

      <section aria-labelledby="fav"><h2 id="fav" className="text-xl">Saved destinations</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">{f.data?.items?.length ? f.data.items.map((d: any) => { const l = bySlug.get(d.slug); return <Link key={d._id} href={`/destinations/${d.slug}`} className="rounded-xl border border-forest/10 bg-white p-4 hover:border-terracotta"><p className="font-medium">{d.name}</p><p className="text-sm text-ink/70">{d.city}</p>{l && <LiveStrip s={l} className="mt-2" />}</Link>; }) : <p className="text-sm text-ink/60">Tap Save on a destination page to keep it here, with its live crowd.</p>}</div></section>
    </div>
  );
}
