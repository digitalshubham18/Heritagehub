"use client";
import { useState } from "react";
import { toast } from "sonner";
import { CalendarClock } from "lucide-react";
import { api } from "@/lib/hooks";
import { Button } from "@/components/ui";
import { fmtTime } from "@/lib/utils";

type Alt = { id: string; start: string; end: string; left: number; window: string };

/** Lets the visitor move their own ticket to another slot on the same day (free, once, until the slot starts). Seats are released and re-held on the server. */
export function SlotChange({ bookingId, onChanged }: { bookingId: string; onChanged: () => void }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const [slots, setSlots] = useState<Alt[] | null>(null);
  async function show() {
    setOpen(true); setBusy(true);
    try { const r = await api(`/api/bookings/${bookingId}/slot`, { method: "GET" } as any); setSlots(r.slots); if (!r.slots.length) toast.info("No other slot with enough seats is free on this day."); }
    catch (e: any) { toast.error(e.message); setOpen(false); }
    finally { setBusy(false); }
  }
  async function move(id: string) {
    setBusy(true);
    try { const r = await api(`/api/bookings/${bookingId}/slot`, { body: { slotId: id } }); toast.success(`Moved. ${r.window}`); setOpen(false); onChanged(); }
    catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }
  if (!open) return <div className="no-print"><Button size="sm" variant="outline" onClick={show}><CalendarClock className="h-4 w-4" aria-hidden />Change slot (free, once)</Button></div>;
  return (
    <div className="no-print space-y-2 rounded-xl border border-forest/20 p-3" role="group" aria-label="Choose another slot">
      <p className="text-sm text-ink/70">Pick another slot on the same day. You can do this once, until your current slot starts.</p>
      {slots === null ? <p className="text-sm">Loading slots…</p> : slots.length === 0 ? <p className="text-sm">No other slot has enough seats left today.</p> : (
        <ul className="grid gap-2 sm:grid-cols-2">{slots.map((s) => (
          <li key={s.id}><button type="button" disabled={busy} onClick={() => move(s.id)} className="w-full rounded-lg border border-forest/25 bg-white px-3 py-2 text-left text-sm hover:bg-forest-50 disabled:opacity-60">
            <span className="font-medium">{fmtTime(s.start)} to {fmtTime(s.end)}</span><span className="block text-xs text-ink/60">{s.left} seats left. {s.window}</span></button></li>))}</ul>)}
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Close</Button>
    </div>
  );
}
