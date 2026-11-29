"use client";
import { useState } from "react";
import { toast } from "sonner";
import { CalendarDays, Check, Clock, MapPin, Phone, Users, X } from "lucide-react";
import { api } from "@/lib/hooks";
import { Button, Card, Input } from "@/components/ui";
import { fmtDate, fmtTime, todayIST } from "@/lib/utils";

const tone: Record<string, string> = { requested: "bg-amber-100 text-amber-900", accepted: "bg-emerald-100 text-emerald-900", declined: "bg-red-100 text-red-900", cancelled: "bg-gray-100 text-gray-700" };
const label: Record<string, string> = { requested: "Waiting for you", accepted: "Accepted", declined: "Declined", cancelled: "Cancelled by visitor" };

/** One request. Accept and Decline are shown only while the request is waiting, and the server only lets the addressed guide use them. */
export function RequestCard({ r, onDone }: { r: any; onDone: () => void }) {
  const [busy, setBusy] = useState(false), [declining, setDeclining] = useState(false), [why, setWhy] = useState("");
  async function decide(status: "accepted" | "declined") {
    setBusy(true);
    try { await api(`/api/guide/requests/${r._id}`, { method: "PATCH", body: { status, decisionNote: why.trim() || undefined } }); toast.success(status === "accepted" ? "Accepted. The visitor has been emailed your details." : "Declined. The visitor has been emailed."); setDeclining(false); onDone(); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  const past = r.date < todayIST();
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-display text-xl text-[#6E1423]"><MapPin className="h-4 w-4 shrink-0" aria-hidden />{r.destination?.name}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"><span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" aria-hidden />{fmtDate(r.date)}</span><span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" aria-hidden />{fmtTime(r.start)}</span><span className="inline-flex items-center gap-1"><Users className="h-4 w-4" aria-hidden />{r.visitors} visitor{r.visitors === 1 ? "" : "s"}</span></p>
          <p className="mt-2 text-sm"><b>{r.visitorName}</b> <span className="font-mono text-xs text-ink/60">{r.reference}</span></p>
          {r.note && <p className="mt-1 rounded-lg bg-ivory-100 px-3 py-2 text-sm text-ink/80">“{r.note}”</p>}
          {r.status === "accepted" && r.visitorPhone && <p className="mt-2 inline-flex items-center gap-1 text-sm"><Phone className="h-4 w-4" aria-hidden />{r.visitorPhone}</p>}
          {r.status === "declined" && r.decisionNote && <p className="mt-1 text-sm text-ink/70">Your note: {r.decisionNote}</p>}
          {r.rating && <p className="mt-1 text-sm text-amber-800">Visitor rating: ★ {r.rating}{r.review ? ` — ${r.review}` : ""}</p>}
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${tone[r.status]}`}>{label[r.status]}</span>
      </div>
      {r.status === "requested" && !past && (
        <div className="mt-4 border-t border-forest/10 pt-3">
          {declining ? (
            <div className="flex flex-wrap items-center gap-2"><Input aria-label="Reason (optional)" placeholder="Reason for the visitor (optional)" maxLength={200} value={why} onChange={(e) => setWhy(e.target.value)} className="min-w-[14rem] flex-1" /><Button size="sm" variant="outline" loading={busy} onClick={() => decide("declined")}>Confirm decline</Button><Button size="sm" variant="ghost" onClick={() => setDeclining(false)}>Back</Button></div>
          ) : (
            <div className="flex gap-2"><Button size="sm" loading={busy} onClick={() => decide("accepted")}><Check className="h-4 w-4" aria-hidden />Accept</Button><Button size="sm" variant="outline" onClick={() => setDeclining(true)}><X className="h-4 w-4" aria-hidden />Decline</Button></div>
          )}
        </div>)}
      {r.status === "requested" && past && <p className="mt-3 text-sm text-ink/60">This visit date has passed, so it can no longer be answered.</p>}
    </Card>
  );
}
