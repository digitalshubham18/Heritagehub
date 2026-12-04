"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, useApi } from "@/lib/hooks";
import { Button, Card, Field, Input, PasswordInput } from "@/components/ui";

export function EmailChange() {
  const me = useApi<any>("/api/auth/me"), tf = useApi<any>("/api/auth/2fa");
  const [v, setV] = useState({ newEmail: "", password: "", code: "" }), [busy, setBusy] = useState(false), [sent, setSent] = useState("");
  async function send() {
    setBusy(true);
    try { const r = await api("/api/auth/email/request", { body: { newEmail: v.newEmail, password: v.password, code: v.code || undefined } }); setSent(r.message); setV({ newEmail: "", password: "", code: "" }); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  return (
    <Card className="space-y-3 p-5"><h2 className="text-lg">Change email</h2>
      <p className="text-sm text-ink/70">Current email: <b>{me.data?.user?.email}</b>. We send a confirmation link to the new address. Nothing changes until you open it.</p>
      {sent && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{sent}</p>}
      <Field label="New email"><Input type="email" autoComplete="email" value={v.newEmail} onChange={(e) => setV({ ...v, newEmail: e.target.value })} /></Field>
      <Field label="Current password"><PasswordInput autoComplete="current-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} /></Field>
      {tf.data?.enabled && <Field label="Code from your authenticator app"><Input inputMode="text" autoComplete="one-time-code" value={v.code} onChange={(e) => setV({ ...v, code: e.target.value })} /></Field>}
      <Button onClick={send} loading={busy} disabled={!v.newEmail || !v.password || (tf.data?.enabled && !v.code)}>Send confirmation link</Button>
    </Card>
  );
}