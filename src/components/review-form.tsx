"use client";
import { useState } from "react";
import { CalendarDays, CheckCircle2, Info, Landmark, Leaf, Lock, Pencil, Send, Star, Store, Users } from "lucide-react";
import { SafeImg } from "./media";
import { HeritageArt } from "./art";
import { cn, fmtDate } from "@/lib/utils";

export type ReviewSite = { name: string; slug?: string; type?: string; photo?: string | null; place?: string };
export type ReviewValues = { rating: number; comment?: string; aspects?: Record<string, number> };

const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
const ASPECTS = [["management", "Management", Users], ["cleanliness", "Cleanliness", Leaf], ["information", "Information", Info], ["facilities", "Facilities", Store]] as const;
const MAROON = "#6E1423", CREAM = "#F7EAD0";
const GOLD_STAR = "fill-[#E7A21B] text-[#C98A0C]";

/** One corner of the ornate frame; flipped for the other three. */
const Corner = ({ className }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 100 100" className={cn("pointer-events-none absolute h-20 w-20 sm:h-32 sm:w-32", className)}>
    <path d="M0 0h100c-28 3-52 11-68 28C16 46 7 70 0 100z" fill={MAROON} />
    <path d="M0 0h80c-22 3-40 9-52 22C15 37 7 56 0 80z" fill="none" stroke="#D9A441" strokeWidth="1.6" />
    <g fill="#D9A441" opacity=".95"><circle cx="20" cy="20" r="4.5" /><circle cx="34" cy="12" r="2.6" /><circle cx="12" cy="34" r="2.6" /><path d="M26 30c6-2 9-6 10-12-6 2-9 6-10 12zM16 46c2-6 6-9 12-10-2 6-6 9-12 10z" /></g>
  </svg>
);

/**
 * The review page: an ornate heritage frame, the site's photo in an arch, a 5-star rating, a short written review (500 characters),
 * four optional aspect ratings, and one Submit button. A review can be submitted ONCE: after that the same layout is shown locked,
 * and nothing can be edited. Used by the signed-in reviews page and by the one-tap link sent to the visitor's phone.
 */
export function ReviewForm({ site, visitDate, existing, initialRating = 0, onSubmit }: {
  site: ReviewSite; visitDate?: string; existing?: (ReviewValues & { at?: string }) | null; initialRating?: number; onSubmit: (v: ReviewValues) => Promise<void>;
}) {
  const [rating, setRating] = useState(existing?.rating || initialRating), [comment, setComment] = useState(existing?.comment || ""), [aspects, setAspects] = useState<Record<string, number>>(existing?.aspects || {});
  const [busy, setBusy] = useState(false), [confirming, setConfirming] = useState(false), [done, setDone] = useState(false), [err, setErr] = useState("");
  const locked = !!existing || done;
  async function submit() {
    setBusy(true); setErr("");
    try { await onSubmit({ rating, comment: comment.trim() || undefined, aspects: Object.keys(aspects).length ? aspects : undefined }); setDone(true); }
    catch (e: any) { setErr(e.message || "We could not save your review."); setConfirming(false); } finally { setBusy(false); }
  }
  return (
    <div className="relative isolate overflow-hidden rounded-[28px] border-2 border-gold/70 p-3 shadow-lift sm:p-6" style={{ background: `linear-gradient(160deg, #FCF4E2, ${CREAM} 60%, #F3E2C0)` }}>
      <div className="pointer-events-none absolute inset-1.5 rounded-[22px] border border-[#6E1423]/30" aria-hidden />
      <Corner className="left-0 top-0" /><Corner className="right-0 top-0 -scale-x-100" /><Corner className="bottom-0 left-0 -scale-y-100" /><Corner className="bottom-0 right-0 -scale-100" />
      <div className="pointer-events-none absolute -left-6 bottom-10 hidden w-56 opacity-[.13] sm:block" aria-hidden><HeritageArt slug={site.slug || "taj-mahal"} type={site.type || "monument"} variant={1} className="h-40 w-full" /></div>
      <div className="pointer-events-none absolute -right-6 bottom-10 hidden w-56 opacity-[.13] sm:block" aria-hidden><HeritageArt slug={site.slug || "taj-mahal"} type={site.type || "monument"} variant={1} className="h-40 w-full" /></div>

      <div className="relative">
        <header className="px-8 pt-3 text-center sm:px-16">
          <p className="inline-flex items-center gap-2 font-display text-2xl font-semibold sm:text-4xl" style={{ color: MAROON }}><Landmark className="h-7 w-7 sm:h-9 sm:w-9" aria-hidden />HeritageHub</p>
          <p className="mt-0.5 text-[11px] text-ink/80 sm:text-sm">Heritage Site Management &amp; Visitor Experience</p>
        </header>
        <div className="mx-auto mt-4 max-w-xl">
          <h1 className="no-bar flex items-center justify-center gap-2.5 rounded-full border-2 border-gold/80 px-4 py-2.5 text-center font-display text-xl text-[#F7EAD0] shadow-md sm:gap-3 sm:py-3 sm:text-3xl" style={{ background: `linear-gradient(180deg, #86203a, ${MAROON})` }}><Pencil className="h-5 w-5 shrink-0 sm:h-7 sm:w-7" aria-hidden />{locked ? "Your Experience" : "Share Your Experience"}</h1>
        </div>
        <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-2 text-center text-sm sm:text-lg"><CalendarDays className="h-5 w-5" style={{ color: MAROON }} aria-hidden />You visited <b className="font-display text-lg sm:text-2xl" style={{ color: MAROON }}>{site.name}</b>{visitDate && <>on <span>{fmtDate(visitDate)}</span></>}</p>

        <div className="mt-4 grid gap-5 rounded-3xl border border-[#6E1423]/25 bg-[#FDF8EC]/80 p-4 backdrop-blur-sm md:grid-cols-[minmax(0,.85fr)_minmax(0,1.4fr)] md:p-6">
          <div className="mx-auto w-full max-w-xs md:max-w-none">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[45%] rounded-b-2xl border-[3px] border-[#D9A441] bg-forest-900 shadow-card md:aspect-[3/4]">
              <SafeImg src={site.photo || undefined} alt={site.name} art={{ slug: site.slug || "taj-mahal", type: site.type || "monument" }} sizes="320px" className="absolute inset-0 h-full w-full" />
            </div>
            {site.place && <p className="mt-2 text-center text-sm text-ink/70">{site.place}</p>}
          </div>

          <div className="min-w-0 space-y-4 md:border-l md:border-[#6E1423]/20 md:pl-6">
            <div>
              <h2 className="text-lg font-semibold sm:text-xl">How was your visit?</h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <div role="radiogroup" aria-label="Your rating" className="flex">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} disabled={locked} onClick={() => setRating(n)}
                      className="flex h-11 w-10 items-center justify-center rounded-lg transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta enabled:hover:scale-110 enabled:active:scale-95 sm:h-14 sm:w-14">
                      <Star className={cn("h-8 w-8 transition-all duration-200 sm:h-10 sm:w-10", n <= rating ? cn(GOLD_STAR, "drop-shadow") : "text-[#C9B99B]")} />
                    </button>))}
                </div>
                <span className="min-h-[2rem] rounded-lg border border-[#D9A441]/60 bg-[#F6E6C6] px-3 py-1 text-sm font-medium" style={{ color: MAROON }} aria-live="polite">{WORDS[rating] || "Tap a star"}</span>
              </div>
            </div>

            <div>
              <label htmlFor="rv-text" className="text-base font-semibold sm:text-lg">Write a review <span className="font-normal text-ink/70">(optional)</span></label>
              <div className="relative mt-2">
                <textarea id="rv-text" value={comment} onChange={(e) => setComment(e.target.value.slice(0, 500))} readOnly={locked} rows={4} maxLength={500} placeholder="Tell other visitors what you enjoyed, and what could be better."
                  className="w-full resize-none rounded-xl border border-[#B98B4A]/70 bg-[#FFFCF5] px-4 pb-7 pt-3 text-[15px] leading-relaxed text-ink placeholder:text-ink/45 read-only:bg-[#F7EFDD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta" />
                <span className="absolute bottom-2 right-3 text-xs text-ink/60">{comment.length} / 500</span>
              </div>
            </div>

            <fieldset>
              <legend className="text-base font-semibold sm:text-lg">Rate your experience <span className="font-normal text-ink/70">(optional)</span></legend>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ASPECTS.map(([k, label, Icon]) => {
                  const v = aspects[k] || 0;
                  return (
                    <div key={k} className={cn("flex flex-col items-center gap-1 rounded-xl border px-1.5 py-2 text-center transition-colors", v ? "border-[#6E1423]/70 bg-[#F4D9CF]" : "border-[#B98B4A]/60 bg-[#FFFCF5]")}>
                      <Icon className="h-5 w-5" style={{ color: MAROON }} aria-hidden />
                      <span className="text-[13px] font-medium sm:text-sm" id={`as-${k}`}>{label}</span>
                      <div role="radiogroup" aria-labelledby={`as-${k}`} className="flex">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button key={n} type="button" role="radio" aria-checked={v === n} aria-label={`${label}: ${n} star${n > 1 ? "s" : ""}`} disabled={locked} onClick={() => setAspects((a) => ({ ...a, [k]: a[k] === n ? 0 : n }))} className="flex h-8 w-6 items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta sm:w-[1.15rem] lg:w-6">
                            <Star className={cn("h-4 w-4", n <= v ? GOLD_STAR : "text-[#C9B99B]")} />
                          </button>))}
                      </div>
                    </div>);
                })}
              </div>
            </fieldset>
          </div>
        </div>

        <div className="mx-auto mt-4 max-w-xl px-1 pb-2">
          {locked ? (
            <div role="status" className="rounded-2xl border border-emerald-700/30 bg-emerald-50/90 p-4 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-700" aria-hidden />
              <p className="mt-1 font-display text-xl text-emerald-900">Thank you for your review!</p>
              <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-emerald-900/80"><Lock className="h-3.5 w-3.5" aria-hidden />Submitted{existing?.at ? ` on ${fmtDate(existing.at.slice(0, 10))}` : ""}. A review can only be submitted once and can't be changed.</p>
            </div>
          ) : (
            <>
              {err && <p role="alert" className="mb-2 rounded-lg bg-red-50 p-2 text-center text-sm text-red-800">{err}</p>}
              <p className="mb-2 flex items-center justify-center gap-1.5 text-center text-xs text-ink/70 sm:text-sm"><Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />You can submit one review for this site. Once submitted, it can't be edited.</p>
              {!confirming ? (
                <button type="button" disabled={!rating} onClick={() => setConfirming(true)} className="btn-shine flex h-14 w-full items-center justify-center gap-3 rounded-full border border-[#D9A441]/70 font-display text-xl text-[#F7EAD0] shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0" style={{ background: `linear-gradient(180deg, #86203a, ${MAROON})` }}><Send className="h-5 w-5" aria-hidden />{rating ? "Submit Review" : "Choose a star rating first"}</button>
              ) : (
                <div className="rounded-2xl border border-[#6E1423]/40 bg-[#FBEFE6] p-3 text-center" role="alertdialog" aria-label="Confirm your review">
                  <p className="text-sm font-medium">Submit your {rating}-star review for {site.name}? You won't be able to change it afterwards.</p>
                  <div className="mt-3 flex gap-2"><button type="button" onClick={() => setConfirming(false)} disabled={busy} className="h-12 flex-1 rounded-full border border-[#6E1423]/40 bg-white font-medium">Go back</button><button type="button" onClick={submit} disabled={busy} className="h-12 flex-[1.4] rounded-full font-medium text-[#F7EAD0] disabled:opacity-60" style={{ background: MAROON }}>{busy ? "Submitting…" : "Yes, submit"}</button></div>
                </div>)}
            </>)}
        </div>
      </div>
    </div>
  );
}
