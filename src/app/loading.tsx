import { Landmark } from "lucide-react";

/** Shown while a page loads: a pulsing heritage mark over shimmering placeholder blocks. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6 sm:p-10" role="status" aria-label="Loading">
      <div className="flex items-center gap-3 text-forest"><span className="flex h-11 w-11 animate-pulse-ring items-center justify-center rounded-2xl bg-terracotta-50 text-terracotta"><Landmark className="h-5 w-5" aria-hidden /></span><span className="font-display text-xl">Loading…</span></div>
      <div className="skeleton h-40 rounded-3xl sm:h-56" />
      <div className="grid gap-4 sm:grid-cols-3"><div className="skeleton h-32 rounded-2xl" /><div className="skeleton h-32 rounded-2xl" /><div className="skeleton h-32 rounded-2xl" /></div>
    </div>
  );
}
