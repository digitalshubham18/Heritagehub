"use client";
import { toast } from "sonner";
import { useState } from "react";
import { api, useApi } from "@/lib/hooks";
import { Badge, Button, Card, Empty, ErrorState, PageSkeleton } from "@/components/ui";

export default function ErasureRequests() {
  const { data, error, reload } = useApi<any>("/api/admin/erasure-requests", { poll: 60000 });
  const [busy, setBusy] = useState("");
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <PageSkeleton />;
  async function decide(id: string, action: "approve" | "reject") {
    let note = "";
    if (action === "reject") { note = (window.prompt("Reason shown to the visitor (optional)") || "").trim(); }
    else if (!window.confirm("Erase this visitor's account and personal details? This can't be undone.")) return;
    setBusy(id);
    try { await api("/api/admin/erasure-requests", { method: "PATCH", body: { id, action, note: note || undefined } }); toast.success(action === "approve" ? "Account erased. The visitor was emailed." : "Request rejected. The visitor was emailed."); reload(); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(""); reload(); }
  }
  const pending = data.items.filter((r: any) => ["pending", "processing"].includes(r.status)), done = data.items.filter((r: any) => !["pending", "processing"].includes(r.status));
  return (
    <div className="space-y-5"><h1 className="text-3xl">Erasure requests</h1>
      <p className="max-w-2xl text-sm text-ink/70">Visitors who asked for their account to be erased. Approving removes their name, email, phone, saved details and review text. Payment amounts, GST and invoices are kept without their details.</p>
      <h2 className="text-xl">Waiting ({pending.length})</h2>
      {pending.length === 0 ? <Empty title="Nothing waiting" /> : pending.map((r: any) => (
        <Card key={r._id} className="space-y-2 p-4">
          <p className="font-medium">{r.name} <span className="text-sm font-normal text-ink/60">{r.email}</span></p>
          <p className="text-xs text-ink/60">Asked on {new Date(r.createdAt).toLocaleString("en-IN")}</p>
          {r.reason && <p className="text-sm">Reason: {r.reason}</p>}
          {r.blockers.length > 0 && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><p className="font-medium">Open items (approval will be refused until these are done):</p><ul className="list-disc pl-5">{r.blockers.map((b: string) => <li key={b}>{b}</li>)}</ul></div>}
          <div className="flex gap-2"><Button variant="outline" size="sm" loading={busy === r._id} onClick={() => decide(r._id, "reject")}>Reject</Button><Button variant="accent" size="sm" loading={busy === r._id} onClick={() => decide(r._id, "approve")}>Approve and erase</Button></div>
        </Card>))}
      <h2 className="text-xl">History</h2>
      <Card className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><thead className="bg-forest-50 text-left"><tr>{["Asked", "Decision", "By", "Note"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{done.length === 0 ? <tr><td colSpan={4} className="p-3 text-ink/60">No decisions yet.</td></tr> : done.map((r: any) => <tr key={r._id} className="border-t border-forest/10"><td className="p-3">{new Date(r.createdAt).toLocaleDateString("en-IN")}</td><td className="p-3"><Badge className={r.status === "completed" ? "bg-emerald-100 text-emerald-900" : "bg-stone-200"}>{r.status === "completed" ? "Erased" : "Rejected"}</Badge></td><td className="p-3">{r.decidedByName}</td><td className="p-3">{r.adminNote || ""}</td></tr>)}</tbody></table></Card>
    </div>
  );
}