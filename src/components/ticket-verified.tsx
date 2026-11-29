"use client";
import { useId } from "react";
import { BadgeCheck, MapPin, QrCode, Ticket, User, Users, XCircle, Landmark } from "lucide-react";
import { HeritageArt } from "./art";
import { RealPhoto } from "./real-photo";

/**
 * The screen a phone shows when a ticket's QR is scanned (or the "Open my ticket" button is pressed): a "Ticket verified" card in the same maroon,
 * gold and cream style as the ticket, with a real photo of the site in an arch and the status of the visit. Viewing it never checks anyone in,
 * so scanning a ticket with a phone camera cannot use the ticket up: only gate staff can record an entry.
 * It shows no name, phone, email or payment details.
 */
const MAROON = "#6E1423", GOLD = "#D9A441", PAPER = "#F7EBCB", INK = "#2b2118";
const ARCH = "M0 1 V0.46 C0 0.38 0.06 0.35 0.11 0.33 C0.10 0.27 0.14 0.23 0.2 0.22 C0.2 0.16 0.26 0.13 0.32 0.12 C0.40 0.10 0.46 0.05 0.5 0 C0.54 0.05 0.60 0.10 0.68 0.12 C0.74 0.13 0.8 0.16 0.8 0.22 C0.86 0.23 0.9 0.27 0.89 0.33 C0.94 0.35 1 0.38 1 0.46 V1 Z";
const MOTIF = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='46' height='46' viewBox='0 0 46 46'><g fill='none' stroke='#D9A441' stroke-opacity='.28' stroke-width='1.1'><path d='M23 5c4 6 4 12 0 18-4-6-4-12 0-18zM23 41c4-6 4-12 0-18-4 6-4 12 0 18zM5 23c6-4 12-4 18 0-6 4-12 4-18 0zM41 23c-6-4-12-4-18 0 6 4 12 4 18 0z'/><circle cx='23' cy='23' r='2.2'/></g></svg>`)}")`;

export type VerifiedProps = {
  name: string; place: string; slug?: string; type?: string; photos?: string[];
  quantity: number; checkedIn: number; ticketTypeText: string; dateText: string; slotText: string; reference: string;
  /** Set by the gate scanner right after staff record an entry: shows ENTRY GRANTED and Checked In. */
  justEntered?: boolean;
};

export function TicketVerified(p: VerifiedProps) {
  const id = useId().replace(/:/g, "");
  const left = Math.max(0, p.quantity - p.checkedIn);
  const all = p.checkedIn >= p.quantity, some = p.checkedIn > 0 && !all;
  const entered = !!p.justEntered && p.checkedIn > 0;
  const badge = entered ? "ENTRY GRANTED" : all ? "ALREADY CHECKED IN" : "VALID FOR ENTRY";
  const scan = entered ? (all ? "Checked In" : `Checked In (${p.checkedIn} of ${p.quantity})`) : all ? `Checked in (${p.quantity} of ${p.quantity})` : some ? `${p.checkedIn} of ${p.quantity} checked in` : "Ready to check in";
  const row = (icon: React.ReactNode, k: string, v: React.ReactNode) => (
    <div className="flex items-center gap-3 py-2.5">
      <span className="shrink-0" style={{ color: MAROON }}>{icon}</span>
      <span className="w-[5.5rem] shrink-0 text-[14px] sm:w-32 sm:text-[15px]" style={{ color: "#4a3b2d" }}>{k}</span>
      <span className="text-[15px]" style={{ color: MAROON }}>:</span>
      <span className="min-w-0 flex-1 text-[16px] font-semibold" style={{ color: INK }}>{v}</span>
    </div>
  );
  return (
    <section aria-label={`Ticket verified for ${p.name}`} className="relative isolate overflow-hidden rounded-[22px] text-center shadow-lift" style={{ background: `linear-gradient(180deg, #FBF3DD 0%, ${PAPER} 100%)`, border: `2px solid ${GOLD}` }}>
      <div className="pointer-events-none absolute inset-[6px] rounded-[17px] border" style={{ borderColor: `${GOLD}99` }} aria-hidden />
      <div className="relative px-4 pb-6 pt-6 sm:px-8">
        <p className="font-display text-3xl font-semibold leading-none sm:text-4xl" style={{ color: MAROON }}>HeritageHub</p>
        <p className="mt-1.5 text-[13px] sm:text-[15px]" style={{ color: INK }}>Heritage Site Management &amp; Visitor Experience</p>
        <div className="mx-auto mt-2 flex w-48 items-center gap-1.5" aria-hidden><span className="h-px flex-1" style={{ background: GOLD }} /><span className="h-1.5 w-1.5 rotate-45" style={{ background: GOLD }} /><span className="h-px flex-1" style={{ background: GOLD }} /></div>

        {/* seal */}
        <div className="relative mx-auto mt-6 flex h-24 w-24 items-center justify-center rounded-full sm:h-28 sm:w-28" style={{ background: `radial-gradient(circle at 35% 30%, #8B1E30, ${MAROON})`, boxShadow: `0 0 0 4px ${PAPER}, 0 0 0 7px ${GOLD}, 0 6px 14px #0003` }}>
          <BadgeCheck className="h-14 w-14 sm:h-16 sm:w-16" style={{ color: PAPER }} strokeWidth={2.2} aria-hidden />
        </div>
        {/* banner */}
        <div className="relative mx-auto -mt-2 max-w-xl rounded-xl px-4 py-3 sm:py-4" style={{ background: MAROON, backgroundImage: MOTIF, boxShadow: `0 0 0 2px ${PAPER}, 0 0 0 4px ${GOLD}` }}>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-5xl" style={{ color: PAPER }}>Ticket Verified</h1>
        </div>
        <p className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full px-6 py-2 font-display text-lg font-bold tracking-wide sm:text-2xl" style={{ background: all ? "#fff" : "#FBEFC8", color: MAROON, border: `1.5px solid ${GOLD}` }}>
          <Ticket className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />{badge}
        </p>

        {/* details */}
        <div className="mx-auto mt-6 grid max-w-3xl overflow-hidden rounded-2xl border text-left sm:grid-cols-[minmax(0,17rem)_1fr]" style={{ borderColor: GOLD, background: "#FFFBF0" }}>
          <div className="relative h-64 sm:h-auto sm:min-h-[19rem]" style={{ background: MAROON, backgroundImage: MOTIF }}>
            <svg width="0" height="0" aria-hidden className="absolute"><defs><clipPath id={`va-${id}`} clipPathUnits="objectBoundingBox"><path d={ARCH} /></clipPath></defs></svg>
            <div className="absolute inset-x-4 bottom-0 top-4" style={{ clipPath: `url(#va-${id})` }}>
              <HeritageArt slug={p.slug || "x"} type={p.type || "monument"} variant={1} className="absolute inset-0 h-full w-full" />
              <RealPhoto alt={p.name} sources={p.photos} wikiTitle={p.name} width={800} eager className="absolute inset-0 h-full w-full object-cover" />
            </div>
            <svg className="pointer-events-none absolute inset-x-4 bottom-0 top-4 h-[calc(100%-1rem)] w-[calc(100%-2rem)]" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden><path d={ARCH} fill="none" stroke={GOLD} strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg>
          </div>
          <div className="divide-y px-4 py-3 sm:px-6" style={{ borderColor: `${GOLD}66` }}>
            <div className="divide-y" style={{ ["--c" as any]: `${GOLD}55` }}>
              {row(<User className="h-6 w-6" aria-hidden />, "Visitor", "Verified")}
              {row(<Ticket className="h-6 w-6" aria-hidden />, "Ticket Type", <>Valid<span className="block text-[13px] font-normal" style={{ color: "#4a3b2d" }}>{p.ticketTypeText}</span></>)}
              {row(<Landmark className="h-6 w-6" aria-hidden />, "Site", <>{p.name}<span className="mt-0.5 flex items-center gap-1 text-[13px] font-normal" style={{ color: "#4a3b2d" }}><MapPin className="h-3.5 w-3.5" aria-hidden />{p.place}</span></>)}
              {row(<Users className="h-6 w-6" aria-hidden />, "Tickets", <>Confirmed<span className="block text-[13px] font-normal" style={{ color: "#4a3b2d" }}>{p.dateText}, {p.slotText}</span></>)}
              {row(<QrCode className="h-6 w-6" aria-hidden />, "Scan Status", (
                <span className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[14px] font-semibold" style={{ background: "#F6E4B4", color: MAROON, border: `1px solid ${GOLD}` }}>
                  <BadgeCheck className="h-4 w-4" aria-hidden />{scan}
                </span>
              ))}
            </div>
          </div>
        </div>
        <p className="mx-auto mt-4 max-w-xl text-xs" style={{ color: "#6b5b4b" }}>
          Booking <span className="font-semibold tracking-wide" style={{ color: INK }}>{p.reference}</span>.
          {left > 0 ? ` ${left} ${left === 1 ? "visitor" : "visitors"} can still enter.` : " Every visitor on this booking has entered."} Only gate staff can record an entry, so viewing this card does not use up the ticket.
        </p>
      </div>
    </section>
  );
}

/** Shown when the ticket link is not valid (changed, cancelled or unknown), in the same style, so a wrong or cancelled ticket is obvious at a glance. */
export function TicketInvalid({ message }: { message: string }) {
  return (
    <section aria-label="Ticket not valid" role="alert" className="relative isolate overflow-hidden rounded-[22px] px-5 py-8 text-center shadow-lift" style={{ background: PAPER, border: `2px solid ${GOLD}` }}>
      <p className="font-display text-3xl font-semibold" style={{ color: MAROON }}>HeritageHub</p>
      <div className="mx-auto mt-5 flex h-20 w-20 items-center justify-center rounded-full" style={{ background: "#fff", boxShadow: `0 0 0 3px ${GOLD}` }}><XCircle className="h-12 w-12" style={{ color: "#9B1C1C" }} aria-hidden /></div>
      <h1 className="mx-auto mt-4 max-w-xl rounded-xl px-4 py-3 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl" style={{ background: "#9B1C1C", color: PAPER }}>Ticket not valid</h1>
      <p className="mx-auto mt-4 max-w-md text-[15px]" style={{ color: INK }}>{message}</p>
    </section>
  );
}
