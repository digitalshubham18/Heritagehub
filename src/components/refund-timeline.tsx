import { fmtDate } from "@/lib/utils";

/** Where a refund stands, in plain steps. The bank step is an estimate: banks usually take 5 to 7 working days for cards and netbanking; UPI is often quicker. */
export function RefundTimeline({ booking, payments }: { booking: any; payments: any[] }) {
  if (!(booking.refundMinor > 0)) return null;
  const rf = (payments || []).filter((p) => p.type === "refund").slice(-1)[0];
  const failed = rf?.status === "failed", started = rf?.status === "succeeded" ? new Date(rf.createdAt) : null;
  const day = (d: Date, n: number) => fmtDate(new Date(d.getTime() + n * 864e5).toISOString().slice(0, 10));
  const steps = [
    { label: "Cancelled", at: booking.cancelledAt ? new Date(booking.cancelledAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "", done: true },
    { label: failed ? "Refund could not be sent. Please contact support with your booking reference." : "Refund sent to your bank", at: started ? started.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : failed ? "" : "Being processed", done: !!started, bad: failed },
    { label: "Money in your account", at: started ? `Usually by ${day(started, 5)} to ${day(started, 7)} (estimate)` : "", done: false },
  ];
  return (
    <ol className="mt-3 space-y-2 border-l-2 border-red-200 pl-4 text-sm" aria-label="Refund progress">
      {steps.map((s) => (<li key={s.label} className="relative"><span className={`absolute -left-[1.4rem] top-1 h-3 w-3 rounded-full ${s.bad ? "bg-red-600" : s.done ? "bg-emerald-600" : "bg-stone-300"}`} aria-hidden /><p className={s.bad ? "font-medium text-red-900" : "font-medium"}>{s.label}</p>{s.at && <p className="text-xs text-ink/70">{s.at}</p>}</li>))}
    </ol>
  );
}
