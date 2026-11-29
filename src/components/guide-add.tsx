"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Languages, Star, UserRound } from "lucide-react";
import { api, useApi } from "@/lib/hooks";
import { Button, Input } from "@/components/ui";
import { inr, todayIST } from "@/lib/utils";

/** On the ticket: ask a local guide to join the visit. The guide's fee is paid to the guide at the meeting point, not through the site. */
export function GuideAdd({ booking, slug }: { booking: any; slug: string }) {
  const [open, setOpen] = useState(false), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const reqs = useApi<any>(`/api/guide-requests?bookingId=${booking._id}`);
  const [guides, setGuides] = useState<any[] | null>(null);
  useEffect(() => { if (!open || guides) return; api(`/api/guides?destination=${slug || ""}`).then((r) => setGuides(r.items)).catch(() => setGuides([])); }, [open, guides, slug]);
  const current = (reqs.data?.items || []).find((r: any) => ["requested", "accepted"].includes(r.status));
  const past = (reqs.data?.items || []).find((r: any) => r.status === "accepted" && r.date <= todayIST() && !r.rating);
  async function ask(g: any) { setBusy(true); try { await api("/api/guide-requests", { body: { bookingId: booking._id, guideId: g._id, note: note.trim() || undefined } }); toast.success("Request sent. You will get an email when the guide answers."); setOpen(false); reqs.reload(); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); } }
  async function cancel() { setBusy(true); try { await api(`/api/guide-requests/${current._id}`, { method: "PATCH", body: { action: "cancel" } }); reqs.reload(); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); } }
  async function rate(n: number) { try { await api(`/api/guide-requests/${past._id}`, { method: "PATCH", body: { rating: n } }); toast.success("Thanks for rating your guide"); reqs.reload(); } catch (e: any) { toast.error(e.message); } }
  if (reqs.loading && !reqs.data) return null;
  if (past) return <div className="no-print rounded-xl border border-forest/15 p-3 text-sm"><p className="mb-1">How was your guide, {past.guide?.name}?</p><div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => rate(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} className="rounded p-1 hover:bg-amber-100"><Star className="h-5 w-5 text-amber-600" aria-hidden /></button>)}</div></div>;
  if (current) return (
    <div className="no-print rounded-xl border border-forest/15 p-3 text-sm" role="status"><p className="flex items-center gap-2 font-medium"><UserRound className="h-4 w-4" aria-hidden />Guide: {current.guide?.name} ({current.status === "accepted" ? "confirmed" : "waiting for their answer"})</p>
      <p className="text-ink/70">Fee {inr(current.guide?.priceMinor || 0)}, paid to the guide at the meeting point.{current.guide?.phone ? ` Phone: ${current.guide.phone}.` : ""}</p>
      <Button size="sm" variant="ghost" loading={busy} onClick={cancel}>Cancel guide request</Button></div>);
  if (!open) return <div className="no-print"><Button size="sm" variant="outline" onClick={() => setOpen(true)}><UserRound className="h-4 w-4" aria-hidden />Add a local guide</Button></div>;
  return (
    <div className="no-print space-y-2 rounded-xl border border-forest/20 p-3" role="group" aria-label="Choose a guide">
      <p className="text-sm text-ink/70">Guides are approved by the site operator. You pay the guide directly at the meeting point.</p>
      {guides === null ? <p className="text-sm">Loading guides…</p> : guides.length === 0 ? <p className="text-sm">No guides are listed for this site yet.</p> : (<>
        <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Note for the guide (language, interests). Optional" aria-label="Note for the guide" />
        <ul className="space-y-2">{guides.map((g) => (<li key={g._id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-forest/15 bg-white p-3"><div className="min-w-0 flex-1 text-sm"><p className="font-medium">{g.name} {g.rating && <span className="text-xs text-amber-800">★ {g.rating} ({g.ratings})</span>}</p>
          {g.languages?.length > 0 && <p className="flex items-center gap-1 text-xs text-ink/70"><Languages className="h-3 w-3" aria-hidden />{g.languages.join(", ")}</p>}{g.bio && <p className="text-xs text-ink/70">{g.bio}</p>}</div>
          <div className="text-right"><p className="font-display">{inr(g.priceMinor)}</p><Button size="sm" loading={busy} onClick={() => ask(g)}>Request</Button></div></li>))}</ul></>)}
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Close</Button>
    </div>
  );
}
