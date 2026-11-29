"use client";
import { useEffect, useRef } from "react";

/** A thin gold bar at the top of the screen that fills as the page is scrolled. */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => { raf = 0; const el = document.documentElement, max = el.scrollHeight - el.clientHeight; if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, el.scrollTop / max) : 0})`; };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return <div ref={bar} className="scroll-progress no-print" aria-hidden />;
}
