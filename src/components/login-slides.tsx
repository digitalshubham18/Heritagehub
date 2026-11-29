"use client";
import { useEffect, useState } from "react";
import { HeritageArt } from "./art";
import { RealPhoto } from "./real-photo";

/** Changes the picture on the sign-in screen every SLIDE_MS (1 second). A real photo is tried first (several sources), the illustrated scene sits underneath as a last resort. */
export const SLIDE_MS = 1000;
const wm = (f: string) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}`;
/** `files` are Wikimedia Commons names tried in order. `wiki` is the Wikipedia article whose lead photo is the final real-photo fallback. `local` is an optional file you can drop into /public/site-photos. */
const SLIDES: { slug: string; name: string; type: string; files?: string[]; wiki?: string; local?: string }[] = [
  { slug: "taj-mahal", name: "Taj Mahal", type: "monument", files: ["Taj_Mahal_(Edited).jpeg", "Taj_Mahal_in_March_2004.jpg"], wiki: "Taj Mahal" },
  { slug: "red-fort", name: "Red Fort", type: "fort", files: ["Delhi_fort.jpg", "Red_Fort_in_Delhi_03-2016_img3.jpg"], wiki: "Red Fort" },
  { slug: "amber-fort", name: "Amber Fort", type: "fort", files: ["Amber_Fort-Jaipur-India0007.JPG", "Amer_Fort_Jaipur.jpg"], wiki: "Amer Fort" },
  { slug: "qutub-minar", name: "Qutub Minar", type: "archaeological", files: ["Qutb_minar_ruins.jpg"], wiki: "Qutb Minar" },
  { slug: "vittala-temple-hampi", name: "Vittala Temple, Hampi", type: "temple", files: ["View_of_main_mantapa_of_Vitthala_temple_complex_in_Hampi.JPG", "Hampi_chariot.jpg"], wiki: "Vittala Temple" },
  { slug: "agra-fort", name: "Agra Fort", type: "fort", files: ["Agra_Fort_2.jpg"], wiki: "Agra Fort" },
  { slug: "national-museum-delhi", name: "National Museum", type: "museum", files: ["National_Museum_New_Delhi.jpg", "National_Museum,_New_Delhi.jpg"], wiki: "National Museum, New Delhi", local: "/site-photos/national-museum-delhi.jpg" },
];

export function LoginSlides() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % SLIDES.length), SLIDE_MS); return () => clearInterval(t); }, []);
  return (
    <div className="absolute inset-0">
      {SLIDES.map((s, k) => (
        <div key={s.slug} className="absolute inset-0 transition-opacity duration-500" style={{ opacity: k === i ? 1 : 0 }}>
          <HeritageArt slug={s.slug} type={s.type} variant={2} className="absolute inset-0 h-full w-full" />
          <RealPhoto alt={s.name} sources={(s.files || []).map(wm)} wikiTitle={s.wiki} local={s.local} width={1280} eager={k < 2} className="absolute inset-0 h-full w-full animate-ken-burns object-cover" />
        </div>
      ))}
      <p className="absolute bottom-4 right-4 rounded-full bg-black/40 px-3 py-1 text-xs text-ivory" aria-live="off">{SLIDES[i].name}</p>
    </div>
  );
}
