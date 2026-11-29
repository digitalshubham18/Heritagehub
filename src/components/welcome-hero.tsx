"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Award, CarFront, Compass, Landmark, MapPin, Ticket } from "lucide-react";
import { HeritageArt } from "./art";
import { RealPhoto } from "./real-photo";
import { fmtTime, istParts, toMin } from "@/lib/utils";

export type HeroSlide = { slug: string; name: string; type?: string; image?: string; place?: string };
export type HeroVisit = { name: string; date: string; start: string; end: string; reference: string };

const TILES = [
  { href: "/destinations", label: "Book a visit", icon: Landmark },
  { href: "/dashboard/tickets", label: "My tickets", icon: Ticket },
  { href: "/dashboard/parking", label: "Parking", icon: CarFront },
  { href: "/crowd-status", label: "Live crowd", icon: Activity },
  { href: "/dashboard/passport", label: "Passport", icon: Award },
  { href: "/plan", label: "Plan a trip", icon: Compass },
];

const hello = (h: number) => (h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");

/** "Starts in 1 h 20 min" / "Your slot is on now" / "Slot ended" for today's visit, from IST. */
function countdown(v: HeroVisit) {
  const { minutes } = istParts(), s = toMin(v.start), e = toMin(v.end);
  if (minutes < s) { const d = s - minutes; return { text: d >= 60 ? `Starts in ${Math.floor(d / 60)} h ${d % 60 ? `${d % 60} min` : ""}`.trim() : `Starts in ${d} min`, live: false }; }
  if (minutes <= e) return { text: "Your slot is on now", live: true };
  return { text: "Your slot has ended", live: false };
}

/**
 * The first thing a visitor sees after signing in: a full-width photo slideshow of popular heritage sites with a time-of-day greeting,
 * a countdown to today's visit when there is one, and big tap-friendly shortcuts. Works from 320 px phones to wide desktops.
 */
export function WelcomeHero({ name, slides, visit, stamps }: { name: string; slides: HeroSlide[]; visit?: HeroVisit | null; stamps: number }) {
  const [i, setI] = useState(0), [, tick] = useState(0), [hour, setHour] = useState<number | null>(null);
  const list = slides.length ? slides : [{ slug: "taj-mahal", name: "Taj Mahal", type: "monument" }];
  useEffect(() => { setHour(new Date().getHours()); }, []);
  useEffect(() => { if (list.length < 2) return; const t = setInterval(() => setI((x) => (x + 1) % list.length), 5000); return () => clearInterval(t); }, [list.length]);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  const cur = list[i % list.length], cd = visit ? countdown(visit) : null;
  return (
    <section aria-label="Welcome" className="space-y-3">
      <div className="relative isolate overflow-hidden rounded-3xl bg-forest text-ivory shadow-lift">
        <div className="absolute inset-0" aria-hidden>
          {list.map((s, k) => (
            <div key={s.slug} className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: k === i % list.length ? 1 : 0 }}>
              <HeritageArt slug={s.slug} type={s.type || "monument"} variant={2} className="absolute inset-0 h-full w-full" />
              <RealPhoto alt="" sources={s.image ? [s.image] : undefined} wikiTitle={s.name} width={1280} eager={k < 2} className="absolute inset-0 h-full w-full animate-ken-burns object-cover" />
            </div>))}
          <div className="absolute inset-0 bg-gradient-to-t from-forest-900/90 via-forest-900/45 to-forest-900/20 sm:bg-gradient-to-r sm:from-forest-900/85 sm:via-forest-900/40 sm:to-transparent" />
        </div>
        <div className="relative flex min-h-[260px] flex-col justify-end gap-4 p-5 sm:min-h-[320px] sm:p-8 lg:min-h-[360px] lg:p-10">
          <div className="stagger max-w-xl">
            <p className="text-sm font-medium uppercase tracking-widest text-ivory/80">{hour === null ? "Welcome" : hello(hour)}</p>
            <h1 className="no-bar mt-1 font-display text-4xl font-semibold leading-tight sm:text-5xl">{name} <span className="inline-block origin-[70%_70%] animate-float" aria-hidden>🙏</span></h1>
            <p className="mt-2 text-base text-ivory/90 sm:text-lg">{visit ? "Your heritage visit is all set." : stamps > 0 ? `${stamps} heritage ${stamps === 1 ? "site" : "sites"} stamped so far. Where next?` : "Walk into history, not a queue. Pick a place and a time slot."}</p>
          </div>
          {visit && cd && (
            <Link href="/dashboard/tickets" className="flex max-w-md items-center gap-3 rounded-2xl bg-white/95 p-3 text-ink shadow-card backdrop-blur hover:bg-white sm:p-4">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${cd.live ? "bg-emerald-100 text-emerald-800" : "bg-terracotta-50 text-terracotta"}`}><Ticket className="h-5 w-5" aria-hidden /></span>
              <span className="min-w-0"><span className="block truncate font-medium">{visit.name}</span><span className="block text-sm text-ink/75">{fmtTime(visit.start)} to {fmtTime(visit.end)} · <span className={cd.live ? "font-semibold text-emerald-800" : "font-semibold text-terracotta"}>{cd.text}</span></span></span>
              <span className="ml-auto shrink-0 rounded-lg bg-terracotta px-3 py-2 text-sm font-medium text-white">Show QR</span>
            </Link>)}
          <p className="flex items-center gap-1.5 text-xs text-ivory/80" aria-live="off"><MapPin className="h-3.5 w-3.5" aria-hidden />{cur.name}{cur.place ? `, ${cur.place}` : ""}</p>
        </div>
      </div>
      <nav aria-label="Quick actions" className="stagger grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3">
        {TILES.map((t) => (
          <Link key={t.href} href={t.href} className="group flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-forest/10 bg-white p-2 text-center text-[13px] font-medium text-forest shadow-card transition hover:-translate-y-0.5 hover:border-terracotta hover:shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta sm:text-sm">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-50 text-forest group-hover:bg-terracotta-50 group-hover:text-terracotta"><t.icon className="h-5 w-5" aria-hidden /></span>
            <span className="leading-tight">{t.label}</span>
          </Link>))}
      </nav>
    </section>
  );
}
