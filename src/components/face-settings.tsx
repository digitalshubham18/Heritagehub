"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, useApi } from "@/lib/hooks";
import { Button, Card, Field, PasswordInput } from "@/components/ui";
import { FaceCapture } from "@/components/face-capture";

export function FaceSettings() {
  const { data, reload } = useApi<any>("/api/auth/face");
  const [pw, setPw] = useState(""), [agree, setAgree] = useState(false), [cam, setCam] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  if (!data) return null;
  if (!data.allowed) return <Card className="p-5"><h2 className="text-lg">Face sign-in</h2><p className="mt-1 text-sm text-ink/70">Not available for admin and operator accounts. They sign in with a password and two-step code.</p></Card>;
  async function save(d: number[][]) {
    setBusy(true); setErr("");
    try { await api("/api/auth/face", { body: { password: pw, descriptors: d } }); toast.success("Face sign-in is on"); setPw(""); setAgree(false); reload(); }
    catch (e: any) { setErr(e.message); } finally { setCam(false); setBusy(false); }
  }
  async function remove() {
    setBusy(true); setErr("");
    try { await api("/api/auth/face", { method: "DELETE", body: { password: pw } }); toast.success("Your face data was deleted"); setPw(""); reload(); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <Card className="space-y-3 p-5">
      <h2 className="text-lg">Face sign-in {data.enabled && <span className="ml-2 text-sm text-emerald-700">On</span>}</h2>
      {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{err}</p>}
      {cam ? <FaceCapture mode="enrol" onDone={save} onCancel={() => setCam(false)} /> : (
        <>
          <p className="text-sm text-ink/80">Use your face instead of typing a password. We store only an encrypted numeric template, never a photo. You can delete it any time.</p>
          <Field label="Current password"><PasswordInput autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          {!data.enabled && <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />I agree to HeritageHub storing an encrypted face template to sign me in{" "}(and, for staff, to record attendance).</label>}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => { setErr(""); setCam(true); }} loading={busy} disabled={!pw || (!data.enabled && !agree)}>{data.enabled ? "Re-scan my face" : "Set up face sign-in"}</Button>
            {data.enabled && <Button variant="outline" onClick={remove} loading={busy} disabled={!pw}>Delete my face data</Button>}
          </div>
        </>
      )}
    </Card>
  );
}