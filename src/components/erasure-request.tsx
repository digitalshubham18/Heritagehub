"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, useApi } from "@/lib/hooks";
import { Button, Card, Field, Input, PasswordInput } from "@/components/ui";

export function ErasureRequestCard({ blocked }: { blocked: boolean }) {
  const { data, reload } = useApi<any>("/api/me/erase-request");
  const [pw, setPw] = useState(""), [reason, setReason] = useState(""), [busy, setBusy] = useState(false);
  const r = data?.request, waiting = r && ["pending", "processing"].includes(r.status);
  async function send() {
    setBusy(true);
    try { await api("/api/me/erase-request", { body: { password: pw, reason: reason || undefined } }); toast.success("Request sent to the administrator"); setPw(""); setReason(""); reload(); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  async function withdraw() {
    setBusy(true);
    try { await api("/api/me/erase-request", { method: "DELETE" }); toast.success("Request withdrawn"); reload(); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  return (
    <Card className="space-y-3 p-5"><h2 className="text-xl">Ask an administrator to erase my account</h2>
      {waiting ? (
        <>
          <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Your request was sent on {new Date(r.createdAt).toLocaleDateString("en-IN")} and is waiting for an administrator. We will email you the result.</p>
          {r.status === "pending" && <Button variant="outline" onClick={withdraw} loading={busy}>Withdraw request</Button>}
        </>
      ) : (
        <>
          {r?.status === "rejected" && <p role="status" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">Your last request was not approved.{r.adminNote ? ` Reason: ${r.adminNote}` : ""}</p>}
          <p className="text-sm text-ink/80">{blocked ? "Some items above must finish first. You can still send a request: an administrator reviews it and can only approve it once they are done." : "Send a request and an administrator will review it. If approved, your account and personal details are erased."} We email you the result.</p>
          <Field label="Password"><PasswordInput autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <Field label="Reason (optional)"><Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} /></Field>
          <Button onClick={send} loading={busy} disabled={!pw}>Send request to administrator</Button>
        </>
      )}
    </Card>
  );
}