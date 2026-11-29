"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { photoSrcSet, photoUrl } from "@/lib/images";

/**
 * 3D ring of a site's real photographs (pure CSS 3D, no extra library). Drag or swipe to spin, use the arrows, or let it
 * turn by itself (paused on hover/touch, and off for people who prefer reduced motion). The front photo is the sharp one.
 */
export type PhotoCredit = { author?: string; license?: string; licenseUrl?: string; sourceUrl?: string } | null;
/** One-line photographer and licence credit (links to the source page when known). */
export function CreditLine({ c, className }: { c?: PhotoCredit; className?: string }) {
  if (!c) return null;
  const who = c.author ? `Photo: ${c.author}` : "Photo";
  return <p className={className}>{c.sourceUrl ? <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">{who}</a> : who}{c.license ? <>{" · "}{c.licenseUrl ? <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">{c.license}</a> : c.license}</> : null}</p>;
}

/** One face of the ring. Tries the CDN thumbnail, then the original address; a photo that still fails is reported so the ring drops it instead of showing an empty card. */
function Face({ url, alt, sizes, eager, style, onDead }: { url: string; alt: string; sizes: string; eager: boolean; style: React.CSSProperties; onDead: () => void }) {
  const [raw, setRaw] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={raw ? url : photoUrl(url, 640)} srcSet={raw ? undefined : photoSrcSet(url)} sizes={sizes} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} referrerPolicy="no-referrer"
      onError={() => (raw ? onDead() : setRaw(true))}
      className="absolute inset-0 h-full w-full rounded-2xl border border-white/20 bg-forest-700 object-cover shadow-2xl" style={style} />
  );
}

export function Gallery3D({ photos: all, name, credits: allCredits }: { photos: string[]; name: string; credits?: PhotoCredit[] }) {
  const [dead, setDead] = useState<Record<string, boolean>>({});
  const keep = all.map((u, i) => i).filter((i) => !dead[all[i]]);
  const photos = keep.map((i) => all[i]), credits = allCredits ? keep.map((i) => allCredits[i]) : undefined;
  const n = Math.max(photos.length, 1), step = 360 / n;
  const [rot, setRot] = useState(0);
  const [auto, setAuto] = useState(true);
  const [w, setW] = useState(900);
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; r: number } | null>(null);
  const hover = useRef(false);
  const reduced = useRef(false);
  useEffect(() => { reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches; if (reduced.current) setAuto(false); }, []);
  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!auto) return;
    let raf = 0, last = performance.now();
    const tick = (t: number) => { if (!drag.current && !hover.current) setRot((r) => r - (t - last) * 0.012); last = t; raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [auto]);

  const cw = Math.min(260, Math.max(150, w * 0.32)), ch = cw * 1.3;
  const radius = Math.max(cw * 0.75, (cw / 2) / Math.tan(Math.PI / Math.max(n, 3)) + 24);
  const front = ((Math.round(-rot / step) % n) + n) % n;
  const go = (d: number) => { setAuto(false); setRot((r) => Math.round(r / step) * step + d * -step); };

  return (
    <section aria-label={`3D photo gallery of ${name}`} className="rounded-3xl bg-gradient-to-b from-forest-900 to-forest p-4 text-ivory shadow-lift">
      <div ref={wrap} className="relative mx-auto select-none overflow-hidden" style={{ height: ch + 90, perspective: Math.max(900, radius * 3), touchAction: "pan-y", cursor: "grab" }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, r: rot }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (drag.current) setRot(drag.current.r + (e.clientX - drag.current.x) * 0.35); }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
        onMouseEnter={() => { hover.current = true; }} onMouseLeave={() => { hover.current = false; }}>
        <div className="absolute left-1/2 top-1/2" style={{ width: cw, height: ch, marginLeft: -cw / 2, marginTop: -ch / 2 - 10, transformStyle: "preserve-3d", transform: `translateZ(${-radius}px) rotateY(${rot}deg)` }}>
          {photos.map((u, i) => (
            <Face key={u} url={u} alt={`${name}, view ${i + 1} of ${n}`} sizes={`${Math.round(cw)}px`} eager={i < 4} onDead={() => setDead((d) => ({ ...d, [u]: true }))}
              style={{ transform: `rotateY(${i * step}deg) translateZ(${radius}px)`, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", opacity: i === front ? 1 : 0.8 }} />
          ))}
        </div>
      </div>
      <div className="mt-1 flex items-center justify-center gap-3">
        <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="rounded-full border border-white/30 p-2 hover:bg-white/10"><ChevronLeft className="h-5 w-5" aria-hidden /></button>
        <p className="min-w-[9rem] text-center text-sm" aria-live="polite">Photo {front + 1} of {n}</p>
        <button type="button" onClick={() => go(1)} aria-label="Next photo" className="rounded-full border border-white/30 p-2 hover:bg-white/10"><ChevronRight className="h-5 w-5" aria-hidden /></button>
        <button type="button" onClick={() => setAuto((a) => !a)} aria-pressed={auto} aria-label={auto ? "Pause rotation" : "Start rotation"} className="rounded-full border border-white/30 p-2 hover:bg-white/10">{auto ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5" aria-hidden />}</button>
      </div>
      <CreditLine c={credits?.[front]} className="mt-2 text-center text-xs text-ivory/80" />
      <p className="mt-1 text-center text-xs text-ivory/60">Drag or swipe to spin the gallery.</p>
    </section>
  );
}
