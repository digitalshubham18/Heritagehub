"use client";
import { useId } from "react";
import { CalendarDays, Clock, MapPin, Users } from "lucide-react";
import { HeritageArt } from "./art";
import { RealPhoto } from "./real-photo";

/**
 * The ticket as the visitor sees it: a real photo of the site inside a cusped Mughal arch on a maroon panel, the site and visit details on cream paper
 * with a maroon skyline along the bottom, and a tear-off stub (after the dashed perforation) with the QR code.
 * The same design is used on the ticket page and on the public ticket link from the email. The PDF draws the same layout separately.
 */
export type TicketDesignProps = {
  name: string; place: string; type?: string; slug?: string; photo?: string; photos?: string[]; unesco?: boolean;
  dateText: string; startText: string; visitorsText: string; reference: string; qr: string; quantity: number; windowText?: string; statusNote?: string;
};

const MAROON = "#6E1423", GOLD = "#D9A441", PAPER = "#F7EBCB", INK = "#2b2118";
const ARCH = "M0 1 V0.46 C0 0.38 0.06 0.35 0.11 0.33 C0.10 0.27 0.14 0.23 0.2 0.22 C0.2 0.16 0.26 0.13 0.32 0.12 C0.40 0.10 0.46 0.05 0.5 0 C0.54 0.05 0.60 0.10 0.68 0.12 C0.74 0.13 0.8 0.16 0.8 0.22 C0.86 0.23 0.9 0.27 0.89 0.33 C0.94 0.35 1 0.38 1 0.46 V1 Z";
/** Small repeating floral motif for the maroon panels. */
const MOTIF = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='46' height='46' viewBox='0 0 46 46'><g fill='none' stroke='#D9A441' stroke-opacity='.28' stroke-width='1.1'><path d='M23 5c4 6 4 12 0 18-4-6-4-12 0-18zM23 41c4-6 4-12 0-18-4 6-4 12 0 18zM5 23c6-4 12-4 18 0-6 4-12 4-18 0zM41 23c-6-4-12-4-18 0 6 4 12 4 18 0z'/><circle cx='23' cy='23' r='2.2'/></g></svg>`)}")`;

function Skyline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 590 90" preserveAspectRatio="none" className={className} aria-hidden fill={MAROON}>
      <path d="M0 90V62h28l6-10 6 10h20V48c0-6 6-10 10-14 4 4 10 8 10 14v14h34V40h6v-8h4v8h6v22h18V56c0-12 8-20 22-30 14 10 22 18 22 30v6h14V30h6V14h3V30h6v32h16V44h14V26l6-8 6 8v18h10v18h26V50c0-14 10-24 26-34 16 10 26 20 26 34v12h14V36h8V20h4v16h8v26h18V46c0-10 8-16 18-22 10 6 18 12 18 22v16h38V52h12V38l8-10 8 10v14h14v38Z" />
    </svg>
  );
}
function Sketch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 120" className={className} aria-hidden fill="none" stroke={MAROON} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M110 8c-18 14-30 24-30 46h60c0-22-12-32-30-46Z M110 2v8 M60 118V44 M160 118V44 M60 44l-5-8h10Z M160 44l-5-8h10Z M80 54h60 M80 118V54 M140 118V54 M96 118V84c0-8 6-14 14-14s14 6 14 14v34 M20 118h180 M30 118V84h26v34 M164 118V84h26v34 M72 54c0-12-8-16-8-20 M148 54c0-12 8-16 8-20" />
    </svg>
  );
}
function Unesco({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 40" className={className} aria-hidden fill="currentColor"><path d="M24 2 3 12v3h42v-3L24 2Z" /><rect x="6" y="18" width="4" height="14" /><rect x="14" y="18" width="4" height="14" /><rect x="22" y="18" width="4" height="14" /><rect x="30" y="18" width="4" height="14" /><rect x="38" y="18" width="4" height="14" /><rect x="3" y="34" width="42" height="4" /></svg>
  );
}
function Lotus({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden fill={GOLD}><path d="M32 4c6 7 8 15 0 26-8-11-6-19 0-26ZM14 12c8 2 14 10 14 20C16 31 10 23 14 12ZM50 12c-8 2-14 10-14 20 12-1 18-9 14-20ZM4 22c8-1 14 3 18 10-9 3-16-1-18-10ZM60 22c-8-1-14 3-18 10 9 3 16-1 18-10ZM20 34h24v3H20Z" /></svg>
  );
}

export function TicketDesign(p: TicketDesignProps) {
  const id = useId().replace(/:/g, "");
  const photos = [p.photo, ...(p.photos || [])].filter((x, i, a): x is string => !!x && a.indexOf(x) === i);
  const cell = (icon: React.ReactNode, k: string, v: string) => (
    <div className="flex min-w-0 flex-col items-center gap-1.5 px-1.5 py-1 text-center sm:px-3 md:flex-row md:justify-start md:gap-3 md:py-2 md:text-left lg:flex-col lg:justify-center lg:px-2 lg:py-1 lg:text-center"><span className="shrink-0" style={{ color: MAROON }}>{icon}</span><div className="min-w-0 max-w-full"><p className="text-[12px] leading-tight" style={{ color: "#6b5b4b" }}>{k}</p><p className="mt-0.5 break-words text-[13px] font-semibold leading-snug sm:text-[15px]" style={{ color: INK }}>{v}</p></div></div>
  );
  return (
    <section aria-label={`Entry ticket for ${p.name}`} className="relative isolate overflow-hidden text-[#2b2118] shadow-lift md:flex md:min-h-[22rem]"
      style={{ background: PAPER, border: `2px solid ${GOLD}`, borderRadius: 18, WebkitMaskImage: "radial-gradient(circle 14px at 0 0,#0000 97%,#000),radial-gradient(circle 14px at 100% 0,#0000 97%,#000),radial-gradient(circle 14px at 0 100%,#0000 97%,#000),radial-gradient(circle 14px at 100% 100%,#0000 97%,#000)", WebkitMaskComposite: "source-in", maskImage: "radial-gradient(circle 14px at 0 0,#0000 97%,#000),radial-gradient(circle 14px at 100% 0,#0000 97%,#000),radial-gradient(circle 14px at 0 100%,#0000 97%,#000),radial-gradient(circle 14px at 100% 100%,#0000 97%,#000)", maskComposite: "intersect" }}>
      <svg width="0" height="0" aria-hidden className="absolute"><defs><clipPath id={`arch-${id}`} clipPathUnits="objectBoundingBox"><path d={ARCH} /></clipPath></defs></svg>
      <div className="pointer-events-none absolute inset-[5px] rounded-[13px] border" style={{ borderColor: `${GOLD}99` }} aria-hidden />

      {/* Left: maroon panel with the arch window onto a real photo */}
      <div className="relative md:w-[35%]" style={{ background: MAROON, backgroundImage: MOTIF }}>
        <div className="relative mx-auto aspect-[4/4.1] w-full max-w-[22rem] px-0 pt-3 md:max-w-none md:pt-4">
          <div className="absolute inset-x-3 bottom-0 top-3 md:inset-x-3 md:top-4" style={{ clipPath: `url(#arch-${id})` }}>
            <HeritageArt slug={p.slug || "x"} type={p.type || "monument"} variant={1} className="absolute inset-0 h-full w-full" />
            <RealPhoto alt={p.name} sources={photos} wikiTitle={p.name} width={800} eager className="absolute inset-0 h-full w-full object-cover" />
          </div>
          <svg className="pointer-events-none absolute inset-x-3 bottom-0 top-3 h-[calc(100%-0.75rem)] w-[calc(100%-1.5rem)] md:top-4 md:h-[calc(100%-1rem)]" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden><path d={ARCH} fill="none" stroke={GOLD} strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg>
        </div>
      </div>

      {/* Middle: details on cream paper */}
      <div className="relative flex-1 overflow-hidden px-4 pb-24 pt-5 text-center sm:px-6 md:pb-28">
        <Sketch className="pointer-events-none absolute -right-2 top-3 hidden w-52 opacity-[.17] sm:block" />
        <div className="relative">
          <div className="mx-auto flex items-center justify-center gap-2" style={{ color: MAROON }}>
            <svg viewBox="0 0 48 40" className="h-9 w-10" aria-hidden fill="currentColor"><path d="M24 4c-6 5-10 8-10 15h20c0-7-4-10-10-15Z" /><rect x="22.8" y="0" width="2.4" height="6" /><rect x="6" y="14" width="5" height="22" /><rect x="37" y="14" width="5" height="22" /><circle cx="8.5" cy="12" r="3" /><circle cx="39.5" cy="12" r="3" /><rect x="12" y="19" width="24" height="17" /><rect x="3" y="36" width="42" height="3" /></svg>
          </div>
          <p className="font-display text-3xl font-semibold leading-none" style={{ color: MAROON }}>HeritageHub</p>
          <div className="mx-auto mt-1.5 flex w-40 items-center gap-1.5"><span className="h-px flex-1" style={{ background: GOLD }} /><span className="h-1.5 w-1.5 rotate-45" style={{ background: GOLD }} /><span className="h-px flex-1" style={{ background: GOLD }} /></div>
          <p className="mt-4 flex items-center justify-center gap-2 font-display text-base" style={{ color: MAROON }}>{p.unesco && <Unesco className="h-7 w-8" />}{p.unesco ? "UNESCO World Heritage Site" : "Heritage site of India"}</p>
          <h2 className="mt-1 font-display text-5xl font-bold leading-[1.05] sm:text-6xl md:text-5xl lg:text-6xl" style={{ color: MAROON }}>{p.name}</h2>
          <p className="mt-3 flex items-start justify-center gap-1.5 font-display text-lg leading-snug" style={{ color: INK }}><MapPin className="mt-0.5 h-5 w-5 shrink-0" style={{ color: MAROON }} aria-hidden /><span className="min-w-0">{p.place}</span></p>
          <hr className="mx-auto my-4 max-w-lg" style={{ borderColor: `${MAROON}66` }} />
          <div className="mx-auto grid max-w-lg grid-cols-3 md:max-w-xs md:grid-cols-1 lg:max-w-lg lg:grid-cols-3" style={{ ["--d" as any]: `${MAROON}44` }}>
            <div className="border-r md:border-b md:border-r-0 lg:border-b-0 lg:border-r" style={{ borderColor: "var(--d)" }}>{cell(<CalendarDays className="h-7 w-7" aria-hidden />, "Date", p.dateText)}</div>
            <div className="border-r md:border-b md:border-r-0 lg:border-b-0 lg:border-r" style={{ borderColor: "var(--d)" }}>{cell(<Clock className="h-7 w-7" aria-hidden />, "Entry Time", p.startText)}</div>
            <div>{cell(<Users className="h-7 w-7" aria-hidden />, "Visitors", p.visitorsText)}</div>
          </div>
          {p.windowText && <p className="mx-auto mt-4 max-w-lg rounded-lg bg-[#1F4D3A] px-3 py-2 text-sm font-medium text-white">{p.windowText}</p>}
          {p.statusNote && <p className="mt-3 text-sm font-medium" style={{ color: MAROON }}>{p.statusNote}</p>}
        </div>
        <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full md:h-24" />
      </div>

      {/* Perforation with punched notches */}
      <div className="relative h-0 border-t-2 border-dashed md:h-auto md:w-0 md:border-l-2 md:border-t-0" style={{ borderColor: `${INK}b3` }} aria-hidden>
        <span className="absolute -top-[13px] left-0 hidden h-6 w-6 -translate-x-[calc(50%+1px)] rounded-full bg-ivory md:block" /><span className="absolute -bottom-[13px] left-0 hidden h-6 w-6 -translate-x-[calc(50%+1px)] rounded-full bg-ivory md:block" />
        <span className="absolute -left-[13px] -top-[13px] h-6 w-6 rounded-full bg-ivory md:hidden" /><span className="absolute -right-[13px] -top-[13px] h-6 w-6 rounded-full bg-ivory md:hidden" />
      </div>

      {/* Right: tear-off stub */}
      <div className="relative flex flex-col items-center md:w-[24%]">
        <div className="flex flex-1 flex-col items-center gap-3 px-5 pb-4 pt-6 md:px-4 md:pt-10">
          <p className="rounded-2xl px-5 py-2 font-display text-lg font-bold tracking-wide sm:text-xl" style={{ background: MAROON, color: PAPER, boxShadow: `0 0 0 2px ${PAPER}, 0 0 0 3px ${GOLD}` }}>ENTRY TICKET</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.qr} alt={`QR code for booking ${p.reference}`} className="h-40 w-40 rounded-md bg-white p-2 shadow-sm md:h-36 md:w-36 lg:h-40 lg:w-40" />
          <p className="break-all text-center font-sans text-sm font-semibold tracking-wide">{p.reference}</p>
          <div className="h-px w-28" style={{ background: GOLD }} />
          <p className="text-center font-display text-base italic">Valid for One-time Entry</p>
          {p.quantity > 1 && <p className="-mt-2 text-center text-xs text-[#6b5b4b]">Admits {p.quantity} visitors</p>}
        </div>
        <div className="relative h-16 w-full md:h-20" aria-hidden>
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full"><path d="M0 40V16C14 16 30 14 42 6 46 3 54 3 58 6 70 14 86 16 100 16V40Z" fill={MAROON} /></svg>
          <div className="absolute inset-x-0 bottom-0 top-[40%]" style={{ backgroundImage: MOTIF }} />
          <Lotus className="absolute bottom-2 left-1/2 h-8 w-12 -translate-x-1/2" />
        </div>
      </div>
    </section>
  );
}
