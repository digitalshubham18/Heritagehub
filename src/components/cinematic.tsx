"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SafeImg } from "./media";
import { cn } from "@/lib/utils";

export type Scene = { slug: string; name: string; type?: string; image?: string; place?: string };

/**
 * Full-screen photographic background: real site photos cross-fade every 6 seconds, each slowly zooming (Ken Burns),
 * the whole stack drifts up slower than the page (parallax), with drifting golden dust and a caption with clickable dots.
 */
export function HeroBackdrop({ scenes }: { scenes: Scene[] }) {
  const list = scenes.length ? scenes : [{ slug: "taj-mahal", name: "Taj Mahal", type: "monument" }];
  const [i, setI] = useState(0), wrap = useRef<HTMLDivElement>(null);
  useEffect(() => { if (list.length < 2) return; const t = setInterval(() => setI((x) => (x + 1) % list.length), 6000); return () => clearInterval(t); }, [list.length]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const on = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (wrap.current) wrap.current.style.transform = `translate3d(0, ${Math.min(window.scrollY, 900) * 0.28}px, 0)`; }); };
    window.addEventListener("scroll", on, { passive: true }); return () => { window.removeEventListener("scroll", on); if (raf) cancelAnimationFrame(raf); };
  }, []);
  const cur = list[i % list.length];
  return (
    <>
      <div className="absolute inset-0 overflow-hidden" aria-hidden>
        <div ref={wrap} className="absolute -inset-x-2 -top-4 bottom-[-12%] will-change-transform">
          {list.map((s, k) => (
            <div key={s.slug} className="absolute inset-0 transition-opacity duration-[1600ms] ease-in-out" style={{ opacity: k === i % list.length ? 1 : 0 }}>
              <SafeImg src={s.image} alt="" art={{ slug: s.slug, type: s.type || "monument", variant: 2 }} priority={k === 0} sizes="100vw" className="absolute inset-0 h-full w-full animate-ken-burns" />
            </div>))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-forest-900/90 via-forest-900/55 to-forest-900/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-900 via-transparent to-forest-900/40" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,rgba(217,164,65,.22),transparent_55%)]" />
        {Array.from({ length: 16 }, (_, k) => <span key={k} className="absolute animate-float-slow rounded-full bg-gold/60 blur-[1px]" style={{ left: `${(k * 37 + 11) % 100}%`, top: `${(k * 53 + 7) % 90}%`, width: 3 + (k % 4) * 2, height: 3 + (k % 4) * 2, animationDelay: `${-(k * 1.7)}s`, animationDuration: `${10 + (k % 5) * 3}s`, opacity: 0.25 + (k % 3) * 0.2 }} />)}
      </div>
      <div className="absolute bottom-6 right-4 z-10 hidden items-center gap-3 sm:flex lg:right-8">
        <div className="text-right text-ivory"><p className="text-[11px] uppercase tracking-widest text-ivory/70">Now showing</p><p className="font-display text-lg leading-tight">{cur.name}</p>{cur.place && <p className="text-xs text-ivory/75">{cur.place}</p>}</div>
        <div className="flex gap-1.5">{list.map((s, k) => <button key={s.slug} type="button" aria-label={`Show ${s.name}`} aria-current={k === i % list.length} onClick={() => setI(k)} className={cn("h-2 rounded-full transition-all duration-500", k === i % list.length ? "w-8 bg-gold" : "w-2 bg-white/50 hover:bg-white/80")} />)}</div>
      </div>
    </>
  );
}

/** A never-ending, slowly drifting strip of real site photos. Pauses when hovered; each tile links to the site. */
export function PhotoMarquee({ items }: { items: any[] }) {
  const list = items.filter((d) => d.image).slice(0, 12);
  if (list.length < 4) return null;
  const row = (suffix: string) => list.map((d) => (
    <Link key={d.slug + suffix} href={`/destinations/${d.slug}`} tabIndex={suffix ? -1 : 0} aria-hidden={suffix ? true : undefined} className="group relative block h-40 w-60 shrink-0 overflow-hidden rounded-2xl shadow-card sm:h-48 sm:w-72">
      <SafeImg src={d.image} alt={suffix ? "" : d.name} art={{ slug: d.slug, type: d.type }} sizes="288px" className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-110" />
      <div className="absolute inset-0 bg-gradient-to-t from-forest-900/80 via-transparent to-transparent" />
      <p className="absolute inset-x-3 bottom-2.5 truncate font-display text-lg text-ivory">{d.name}</p>
    </Link>));
  return (
    <div className="relative overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]" aria-label="Heritage sites">
      <div className="marquee flex w-max gap-4 hover:[animation-play-state:paused]">{row("")}{row("-copy")}</div>
    </div>
  );
}

/** Section heading with a small gold label, a big title and an ornament that draws itself when scrolled into view. */
export function SectionTitle({ eyebrow, title, sub, id, align = "left" }: { eyebrow: string; title: React.ReactNode; sub?: React.ReactNode; id?: string; align?: "left" | "center" }) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      <p className={cn("flex items-center gap-3 text-xs font-semibold uppercase tracking-[.22em] text-terracotta", align === "center" && "justify-center")}><span className="h-px w-8 bg-gold" aria-hidden />{eyebrow}</p>
      <h2 id={id} className="mt-3 text-3xl leading-[1.1] sm:text-5xl">{title}</h2>
      <span className={cn("mt-4 block h-1 w-20 origin-left animate-draw-line rounded-full bg-gradient-to-r from-gold to-terracotta", align === "center" && "mx-auto origin-center")} aria-hidden />
      {sub && <p className="mt-4 text-lg leading-relaxed text-ink/75">{sub}</p>}
    </div>
  );
}

/** A dark banner with drifting colour glows and a self-drawing underline: the top of an inner page (about, contact, plan, passes, staff and admin home). */
export function PageHero({ eyebrow, title, sub, tone = "forest", children, className }: { eyebrow?: string; title: React.ReactNode; sub?: React.ReactNode; tone?: "forest" | "terracotta" | "maroon"; children?: React.ReactNode; className?: string }) {
  const bg = tone === "terracotta" ? "bg-gradient-to-br from-terracotta-600 via-terracotta to-[#7c3519]" : tone === "maroon" ? "bg-gradient-to-br from-maroon via-maroon to-maroon-700" : "bg-gradient-to-br from-forest-900 via-forest-900 to-[#1b4a38]";
  return (
    <header className={cn("relative isolate overflow-hidden rounded-3xl px-6 py-8 text-ivory shadow-lift sm:px-10 sm:py-12", bg, className)}>
      <div className="bg-jali-light absolute inset-0 opacity-70" aria-hidden />
      <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 animate-float-slow rounded-full bg-gold/30 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 animate-float-slow rounded-full bg-white/10 blur-3xl [animation-delay:-6s]" aria-hidden />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="stagger min-w-0 max-w-2xl">
          {eyebrow && <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[.22em] text-gold"><span className="h-px w-8 bg-gold" aria-hidden />{eyebrow}</p>}
          <h1 className="no-bar mt-3 text-3xl leading-tight sm:text-5xl">{title}</h1>
          {sub && <p className="mt-3 text-ivory/85 sm:text-lg">{sub}</p>}
          <span className="mt-4 block h-1 w-20 origin-left animate-draw-line rounded-full bg-gradient-to-r from-gold to-white/70" aria-hidden />
        </div>
        {children && <div className="relative shrink-0">{children}</div>}
      </div>
    </header>
  );
}

/** The booking journey as an animated progress bar: Choose slot, Your details, Payment, Your ticket. `current` is 0 to 3. */
export function BookingSteps({ current, className }: { current: number; className?: string }) {
  const steps = ["Choose a slot", "Your details", "Payment", "Your ticket"];
  return (
    <ol aria-label="Booking progress" className={cn("relative grid grid-cols-4 gap-2", className)}>
      <span className="absolute left-[12.5%] right-[12.5%] top-[18px] h-1 rounded-full bg-forest/10" aria-hidden />
      <span className="absolute left-[12.5%] top-[18px] h-1 rounded-full bg-gradient-to-r from-gold to-terracotta transition-all duration-1000" style={{ width: `${(Math.min(current, 3) / 3) * 75}%` }} aria-hidden />
      {steps.map((s, k) => {
        const done = k < current, on = k === current;
        return (
          <li key={s} aria-current={on ? "step" : undefined} className="relative z-10 flex flex-col items-center gap-1.5 text-center">
            <span className={cn("flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-semibold transition-all duration-500", done ? "border-terracotta bg-terracotta text-white" : on ? "animate-pulse-ring border-terracotta bg-white text-terracotta" : "border-forest/20 bg-white text-ink/50")}>{done ? "✓" : k + 1}</span>
            <span className={cn("text-xs sm:text-sm", on ? "font-semibold text-forest" : done ? "text-ink/80" : "text-ink/50")}>{s}</span>
          </li>);
      })}
    </ol>
  );
}
