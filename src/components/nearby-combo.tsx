"use client";
import Link from "next/link";
import { Route } from "lucide-react";
import { useApi } from "@/lib/hooks";
import { Card } from "@/components/ui";
import { fmtDate } from "@/lib/utils";

/** "Plan a second visit the same day": nearby bookable sites with a rough drive time, linking to their booking page on the same date. Each site is booked on its own. */
export function NearbyCombo({ slug, date }: { slug: string; date: string }) {
  const r = useApi<any>(`/api/combos?destination=${encodeURIComponent(slug)}`);
  const items: any[] = r.data?.items || [];
  if (!items.length) return null;
  return (
    <section aria-labelledby="combo"><h2 id="combo" className="flex items-center gap-2 text-2xl"><Route className="h-5 w-5" aria-hidden />Add a nearby visit on {fmtDate(date)}</h2>
      <p className="mt-1 text-sm text-ink/70">Leave 2 to 3 hours here, then travel on. Pick the second slot to start after the drive time shown (rough estimate, traffic varies). Each site is booked and paid separately.</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">{items.map((x) => (
        <li key={x.slug}><Card className="p-4"><Link href={`/destinations/${x.slug}?date=${date}`} className="font-display text-lg text-forest underline-offset-2 hover:underline">{x.name}</Link>
          <p className="text-sm text-ink/70">{x.city ? `${x.city}. ` : ""}About {x.roadKm} km, around {x.minutes} min by road</p></Card></li>))}</ul>
    </section>
  );
}
