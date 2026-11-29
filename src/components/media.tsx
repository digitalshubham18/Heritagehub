"use client";
import { useEffect, useRef, useState } from "react";
import { HeritageArt } from "./art";
import { cn } from "@/lib/utils";
import { photoSrcSet, photoUrl } from "@/lib/images";

type Art = { slug: string; type?: string; variant?: number };
/**
 * Real photograph of the site. The illustrated scene is always kept underneath (and `artOnly` shows just the scene), so the illustrated look is never lost.
 * Photos come from a direct CDN thumbnail at the size the screen needs (srcset), not the full-size original.
 * Pass `priority` for the large image at the top of a page so it starts loading immediately.
 */
export function SafeImg({ src, alt, className, art, priority, artOnly, sizes = "(min-width: 1024px) 50vw, 100vw" }: { src?: string; alt: string; className?: string; art?: Art; priority?: boolean; artOnly?: boolean; sizes?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "bad">("idle");
  const [raw, setRaw] = useState(false); // second try: the untouched original URL
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { setState("idle"); setRaw(false); }, [src]);
  useEffect(() => { if (ref.current?.complete && ref.current.naturalWidth > 0) setState("ok"); }, [src, raw]);
  const direct = !raw && src ? photoUrl(src, 800) : src;
  const srcSet = !raw ? photoSrcSet(src) : undefined;
  return (
    <div className={cn("relative overflow-hidden bg-forest", className)}>
      {(art ? <HeritageArt {...art} className="absolute inset-0 h-full w-full" /> : <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-forest to-forest-700 p-4 text-center font-display text-xl text-ivory/90">{alt}</div>)}
      {src && !artOnly && state !== "bad" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={ref} src={direct} srcSet={srcSet} sizes={srcSet ? sizes : undefined} alt={alt} decoding="async" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} referrerPolicy="no-referrer"
          onLoad={() => setState("ok")} onError={() => (raw ? setState("bad") : setRaw(true))}
          className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-300", state === "ok" ? "opacity-100" : "opacity-0")} />
      )}
    </div>
  );
}
