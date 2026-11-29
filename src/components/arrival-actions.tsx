"use client";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowRightLeft, DoorOpen } from "lucide-react";
import { api } from "@/lib/hooks";
import { Button, Input } from "@/components/ui";

/** Shown to gate staff when a ticket is turned away only because the visitor is outside their slot window. */
export function ArrivalActions({ code, destinationId, quantity, early, onDone }: { code: string; destinationId?: string; quantity?: number; early?: boolean; onDone: () => void }) {
  const [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  async function run(action: "move" | "allow") {
    if (action === "allow" && note.trim().length < 3) { toast.error("Write a short note first (why you are letting them in)."); return; }
    setBusy(true);
    try {
      const r = await api("/api/staff/arrival", { body: { code, action, destinationId, quantity, note: note.trim() || undefined } });
      toast.success(r.moved ? `Moved to ${r.start} to ${r.end}. ${r.window}` : `Allowed in (${r.quantity}). Saved with your note.`);
      onDone();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  return (
    <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3" role="group" aria-label="Visitor outside slot window">
      <p className="text-sm font-medium text-amber-900">{early ? "Arrived early." : "Arrived late."} Choose what to do:</p>
      <div className="flex flex-wrap items-end gap-2">
        <Button size="sm" variant="outline" loading={busy} onClick={() => run("move")}><ArrowRightLeft className="h-4 w-4" aria-hidden />Move to next available slot</Button>
        <div className="flex min-w-[14rem] flex-1 items-end gap-2"><label className="sr-only" htmlFor="arrival-note">Reason for letting them in</label>
          <Input id="arrival-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (required to allow in)" maxLength={300} />
          <Button size="sm" loading={busy} onClick={() => run("allow")}><DoorOpen className="h-4 w-4" aria-hidden />Allow in</Button></div>
      </div>
      <p className="text-xs text-amber-900/80">Both actions are saved in the audit log.</p>
    </div>
  );
}
