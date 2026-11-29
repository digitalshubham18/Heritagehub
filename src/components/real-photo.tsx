"use client";
import { useEffect, useMemo, useState } from "react";
import { photoUrl } from "@/lib/images";

const wikiCache = new Map<string, Promise<string | null>>();
/** A real photograph of a place from its Wikipedia article (the lead image). Used when the stored photo addresses fail to load. */
function wikiPhoto(title: string): Promise<string | null> {
  let p = wikiCache.get(title);
  if (!p) {
    p = fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`, { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j?.originalimage?.source && j.type !== "disambiguation" ? String(j.thumbnail?.source || j.originalimage.source) : null))
      .catch(() => null);
    wikiCache.set(title, p);
  }
  return p;
}

/**
 * A real photo that keeps trying until one loads: our own copy, the stored Wikimedia photos in order, then the lead photo of the place's Wikipedia article.
 * If every source fails it renders nothing, so the illustration drawn underneath by the caller shows instead of a broken image.
 */
export function RealPhoto({ sources, wikiTitle, local, alt, width = 1280, className, eager }: { sources?: (string | undefined)[]; wikiTitle?: string; local?: string; alt: string; width?: number; className?: string; eager?: boolean }) {
  const [wiki, setWiki] = useState<string | null>(null), [i, setI] = useState(0);
  const key = (sources || []).join("|");
  const list = useMemo(() => [local, ...(sources || []).filter(Boolean).slice(0, 4).map((s) => photoUrl(s as string, width)), wiki].filter(Boolean) as string[], [local, key, wiki, width]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setI(0); }, [key, local]);
  useEffect(() => { let on = true; if (wikiTitle) wikiPhoto(wikiTitle).then((u) => on && setWiki(u)); return () => { on = false; }; }, [wikiTitle]);
  const src = list[i];
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img key={src} src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" onError={() => setI((n) => n + 1)} className={className} />;
}
