"use client";
import { useEffect, useRef, useState } from "react";
import { partInfo } from "@/lib/model-parts";

/**
 * Built-in 3D model for sites that have no Sketchfab model yet. It is a simplified, stylised build made from solid
 * blocks (pure CSS 3D, no library): drag to turn it, or let it spin. It is NOT a scan or an accurate reconstruction,
 * and the screen says so. Add a real Sketchfab model in Admin > 3D models and that one is shown instead.
 */
type B = { w: number; h: number; d: number; x?: number; y?: number; z?: number; c: string; part?: string };
const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

/** A solid block. y is the height of its base above the ground. */
function Block({ w, h, d, x = 0, y = 0, z = 0, c, part, active, onPick }: B & { active?: boolean; onPick?: (p: string) => void }) {
  // Mouse and touch picking is a convenience on the 3D scene; the same parts are real buttons under the model, so keyboard and screen-reader users lose nothing.
  // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
  const face = (t: string, ww: number, hh: number, k: number) => <div onClick={part && onPick ? (e) => { e.stopPropagation(); onPick(part); } : undefined} style={{ position: "absolute", left: "50%", top: "50%", width: ww, height: hh, marginLeft: -ww / 2, marginTop: -hh / 2, background: shade(c, k), transform: t, backfaceVisibility: "hidden", border: active ? "2px solid #F2B84B" : "1px solid rgba(0,0,0,.08)", filter: active ? "brightness(1.25) saturate(1.3)" : undefined, cursor: part ? "pointer" : undefined }} />;
  return (
    <div style={{ position: "absolute", left: "50%", top: "50%", transformStyle: "preserve-3d", transform: `translate3d(${x}px, ${-(y + h / 2)}px, ${z}px)` }}>
      {face(`translateZ(${d / 2}px)`, w, h, 1)}{face(`rotateY(180deg) translateZ(${d / 2}px)`, w, h, 0.8)}
      {face(`rotateY(90deg) translateZ(${w / 2}px)`, d, h, 0.9)}{face(`rotateY(-90deg) translateZ(${w / 2}px)`, d, h, 0.7)}
      {face(`rotateX(90deg) translateZ(${h / 2}px)`, w, d, 1.12)}{face(`rotateX(-90deg) translateZ(${h / 2}px)`, w, d, 0.6)}
    </div>
  );
}
/** Stepped dome: slabs that get narrower toward the top. */
const dome = (cx: number, cz: number, y: number, r: number, c: string, steps = 6): B[] => Array.from({ length: steps }, (_, i) => { const k = Math.cos((i / steps) * (Math.PI / 2) * 0.95); const s = Math.max(6, 2 * r * k); return { w: s, d: s, h: r / 3, x: cx, z: cz, y: y + (i * r) / 3.4, c }; });
/** Stepped pyramid or tower: each level is smaller than the one below. */
const tiers = (cx: number, cz: number, y: number, w: number, n: number, h: number, c: string, shrink = 0.8): B[] => Array.from({ length: n }, (_, i) => ({ w: w * Math.pow(shrink, i), d: w * Math.pow(shrink, i), h, x: cx, z: cz, y: y + i * h, c }));

const tag = (part: string, bs: B[]): B[] => bs.map((b) => ({ ...b, part }));

/** Blocks for a site type. Each block carries the name of the real feature it stands for, so a click can explain it. */
export function buildModel(type: string): B[] {
  const stone = "#E9E1D0", red = "#B5502F", sand = "#C99B6A", dark = "#6B5A47", green = "#7BA088";
  if (type === "fort") {
    const corners = [[120, 120], [-120, 120], [120, -120], [-120, -120]];
    return [
      { w: 330, d: 330, h: 8, y: -8, c: green }, { w: 250, d: 250, h: 10, c: sand },
      ...tag("walls", [{ w: 240, d: 20, h: 55, z: 120, y: 10, c: red }, { w: 240, d: 20, h: 55, z: -120, y: 10, c: red }, { w: 20, d: 240, h: 55, x: 120, y: 10, c: red }, { w: 20, d: 240, h: 55, x: -120, y: 10, c: red }]),
      ...corners.flatMap(([x, z]) => [...tag("towers", [{ w: 42, d: 42, h: 85, x, z, y: 10, c: red }]), ...tag("pavilion", dome(x, z, 95, 22, stone, 4))]),
      ...tag("palace", [{ w: 90, d: 90, h: 50, y: 10, c: red }, { w: 70, d: 70, h: 24, y: 60, c: sand }]), ...tag("pavilion", dome(0, 0, 84, 30, stone, 5)),
    ];
  }
  if (type === "temple") return [
    { w: 330, d: 330, h: 8, y: -8, c: green }, ...tag("platform", [{ w: 240, d: 240, h: 12, c: dark }, { w: 70, d: 18, h: 10, z: 160, y: 12, c: dark }]),
    ...tag("shrine", [...tiers(0, 0, 12, 190, 9, 20, sand, 0.84), { w: 30, d: 30, h: 26, y: 192, c: red }]), ...tag("hall", [{ w: 60, d: 40, h: 50, z: 130, y: 12, c: sand }]),
    ...tag("chariot", [{ w: 40, d: 28, h: 8, x: -150, z: 120, y: 12, c: dark }, { w: 34, d: 22, h: 24, x: -150, z: 120, y: 20, c: sand }, { w: 26, d: 18, h: 10, x: -150, z: 120, y: 44, c: red }, { w: 6, d: 26, h: 20, x: -172, z: 120, y: 12, c: dark }, { w: 6, d: 26, h: 20, x: -128, z: 120, y: 12, c: dark }]),
  ];
  if (type === "museum") return [
    { w: 330, d: 330, h: 8, y: -8, c: green }, ...tag("halls", [{ w: 260, d: 160, h: 70, y: 0, c: stone }]),
    ...tag("colonnade", [{ w: 280, d: 40, h: 14, z: 90, y: 0, c: dark }, ...[-100, -50, 0, 50, 100].map((x) => ({ w: 16, d: 16, h: 70, x, z: 90, y: 14, c: "#F4EEDF" })), { w: 280, d: 60, h: 14, z: 90, y: 84, c: dark }]), ...tag("dome", dome(0, -20, 70, 48, "#B9B3A0", 5)),
  ];
  if (type === "archaeological") return [
    { w: 330, d: 330, h: 8, y: -8, c: green }, ...tag("plinth", [{ w: 170, d: 170, h: 10, c: dark }]), ...tag("tower", tiers(0, 0, 10, 80, 5, 40, red, 0.82)), ...tag("top", tiers(0, 0, 210, 26, 1, 20, stone)),
    ...tag("arcades", [{ w: 14, d: 120, h: 40, x: 120, y: 0, c: sand }, { w: 14, d: 120, h: 40, x: -120, y: 0, c: sand }]), ...tag("ironpillar", [{ w: 8, d: 8, h: 48, x: 75, z: 85, y: 10, c: "#4A4A4A" }]),
  ];
  // monument (default): a domed tomb on a platform with four minarets
  const mc = [[130, 130], [-130, 130], [130, -130], [-130, -130]];
  return [
    ...tag("gardens", [{ w: 330, d: 330, h: 8, y: -8, c: green }]), ...tag("plinth", [{ w: 270, d: 270, h: 14, y: 0, c: "#F4EEDF" }]),
    ...tag("tomb", [{ w: 150, d: 150, h: 90, y: 14, c: stone }, { w: 160, d: 160, h: 8, y: 104, c: "#F4EEDF" }]), ...tag("dome", dome(0, 0, 112, 52, "#FBF6EA", 7)),
    ...tag("minarets", mc.flatMap(([x, z]) => [{ w: 20, d: 20, h: 130, x, z, y: 14, c: "#F4EEDF" }, { w: 28, d: 28, h: 6, x, z, y: 70, c: "#E3D9C3" }, ...dome(x, z, 144, 13, "#FBF6EA", 3)])),
  ];
}

export function FallbackModel3D({ type, name, slug }: { type: string; name: string; slug?: string }) {
  const [rot, setRot] = useState(-25), [auto, setAuto] = useState(true), [zoom, setZoom] = useState(1), [sel, setSel] = useState<string | null>(null);
  const drag = useRef<{ x: number; r: number } | null>(null), moved = useRef(false);
  const info = partInfo(slug, type), parts = buildModel(type);
  const keys = Object.keys(info).filter((k) => parts.some((b) => b.part === k));
  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = performance.now();
    const tick = (t: number) => { if (!drag.current) setRot((r) => r + (t - last) * 0.02); last = t; raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [auto]);
  function down(e: React.PointerEvent) {
    drag.current = { x: e.clientX, r: rot }; moved.current = false; setAuto(false);
    const mv = (ev: PointerEvent) => { if (!drag.current) return; if (Math.abs(ev.clientX - drag.current.x) > 4) moved.current = true; setRot(drag.current.r + (ev.clientX - drag.current.x) * 0.5); };
    const up = () => { drag.current = null; window.removeEventListener("pointermove", mv); };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up, { once: true });
  }
  const pick = (k: string) => { if (moved.current) return; setSel(k); setAuto(false); };
  const cur = sel ? info[sel] : null;
  return (
    <section aria-label={`Interactive 3D model of ${name}`} className="overflow-hidden rounded-3xl bg-gradient-to-b from-forest-900 to-forest shadow-lift">
      <div className="relative h-80 w-full select-none overflow-hidden md:h-[30rem]" style={{ perspective: 1100, touchAction: "pan-y", cursor: "grab" }} onPointerDown={down}
        onWheel={(e) => setZoom((z) => Math.max(0.6, Math.min(1.8, z - e.deltaY * 0.001)))}>
        <div className="absolute left-1/2 top-[62%]" style={{ transformStyle: "preserve-3d", transform: `scale(${zoom * 1.05}) rotateX(-22deg) rotateY(${rot}deg)` }}>{parts.map((b, i) => <Block key={i} {...b} active={!!sel && b.part === sel} onPick={pick} />)}</div>
        <p className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/40 px-3 py-1 text-xs text-ivory">{sel ? "Tap another part, or drag to turn" : "Tap a part of the building to learn about it"}</p>
      </div>
      <div className="space-y-3 bg-ivory p-4 text-ink">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Parts of the building">{keys.map((k) => <button key={k} type="button" aria-pressed={sel === k} onClick={() => { setSel(k); setAuto(false); }} className={`rounded-full border px-3 py-1 text-sm ${sel === k ? "border-forest bg-forest text-ivory" : "border-forest/25 bg-white hover:bg-forest/10"}`}>{info[k].title}</button>)}</div>
        <div aria-live="polite" className="min-h-[5rem] rounded-xl border border-forest/15 bg-white p-4">{cur ? <><h3 className="font-display text-lg text-forest">{cur.title}</h3><p className="mt-1 text-sm leading-relaxed">{cur.text}</p></> : <p className="text-sm text-ink/70">Pick a part, such as the {keys[0] ? info[keys[0]].title.toLowerCase() : "building"}, to see what it is and why it matters.</p>}</div>
        <div className="flex items-center justify-between gap-3 text-xs text-ink/60"><p>Simplified illustrative model of {name}, not a scan. Summaries are brief; the site&apos;s own information boards are the authority.</p>
          <button type="button" onClick={() => setAuto((a) => !a)} aria-pressed={auto} className="shrink-0 rounded-full border border-forest/30 px-3 py-1 hover:bg-forest/10">{auto ? "Pause" : "Spin"}</button></div>
      </div>
    </section>
  );
}
