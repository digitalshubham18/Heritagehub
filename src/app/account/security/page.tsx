"use client";
import { EmailChange } from "@/components/email-change";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { api, useApi } from "@/lib/hooks";
import { FaceSettings } from "@/components/face-settings";
import { GoogleConnect } from "@/components/google-connect";
import { Button, Card, Field, Input, PasswordInput, PageSkeleton, ErrorState } from "@/components/ui";

function Security() {
  const required = useSearchParams().get("required") === "1";
  const { data, error, loading, reload } = useApi<any>("/api/auth/2fa");
  const me = useApi<any>("/api/auth/me");
  const [setup, setSetup] = useState<any>(null); const [code, setCode] = useState(""); const [codes, setCodes] = useState<string[] | null>(null);
  const [pw, setPw] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const home = me.data?.user?.role === "admin" || me.data?.user?.role === "operator" ? "/admin" : me.data?.user?.role === "staff" ? "/staff" : me.data?.user?.role === "guide" ? "/guide" : "/dashboard";

  async function run(fn: () => Promise<void>) { setBusy(true); setErr(""); try { await fn(); } catch (e: any) { setErr(e.message); } finally { setBusy(false); } }
  const start = () => run(async () => { setSetup(await api("/api/auth/2fa/setup", { body: {} })); setCode(""); });
  const enable = () => run(async () => { const r = await api("/api/auth/2fa/enable", { body: { code } }); setCodes(r.recoveryCodes); setSetup(null); setCode(""); reload(); toast.success("Two-step sign-in is on"); });
  const disable = () => run(async () => { await api("/api/auth/2fa/disable", { body: { password: pw, code } }); setPw(""); setCode(""); reload(); toast.success("Two-step sign-in is off"); });
  const regen = () => run(async () => { const r = await api("/api/auth/2fa/recovery", { body: { password: pw, code } }); setCodes(r.recoveryCodes); setPw(""); setCode(""); reload(); });

  if (loading) return <div className="mx-auto max-w-xl p-6"><PageSkeleton /></div>;
  if (error) return <div className="mx-auto max-w-xl p-6"><ErrorState message={error} onRetry={reload} /></div>;
  return (
    <main className="mx-auto max-w-xl space-y-5 p-4 py-10">
      <h1 className="text-3xl">Account security</h1>
      {required && !data.enabled && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Managers must turn on two-step sign-in before using the admin tools. It takes about a minute.</p>}
      {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{err}</p>}

      {codes && (
        <Card className="space-y-3 p-5">
          <h2 className="text-xl">Save your recovery codes</h2>
          <p className="text-sm text-ink/80">Each code works once if you lose your phone. They are shown only now. Store them somewhere safe, away from your phone.</p>
          <ul className="grid grid-cols-2 gap-1 rounded-lg bg-ivory-100 p-3 font-mono text-sm">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
          <div className="flex gap-2"><Button variant="outline" onClick={() => { navigator.clipboard?.writeText(codes.join("\n")); toast.success("Copied"); }}>Copy</Button><Button onClick={() => setCodes(null)}>I've saved them</Button></div>
        </Card>
      )}

      <Card className="space-y-4 p-5">
        <div className="flex items-center justify-between"><h2 className="text-xl">Two-step sign-in</h2><span className={`rounded-full px-3 py-1 text-xs ${data.enabled ? "bg-forest-50 text-forest" : "bg-stone-100"}`}>{data.enabled ? "On" : "Off"}</span></div>
        {!data.enabled && !setup && (<><p className="text-sm text-ink/80">After your password, you'll enter a 6-digit code from an authenticator app (Google Authenticator, Microsoft Authenticator, Authy, 1Password).</p><Button onClick={start} loading={busy}>Set up</Button></>)}
        {setup && (
          <div className="space-y-3">
            <p className="text-sm">1. Scan this QR code with your authenticator app.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.qr} alt="QR code to add HeritageHub to your authenticator app" width={200} height={200} className="rounded-lg border" />
            <p className="text-xs text-ink/70">Can't scan? Enter this key by hand: <span className="select-all font-mono">{setup.secret}</span></p>
            <p className="text-sm">2. Type the 6-digit code it shows.</p>
            <Field label="Code"><Input inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" /></Field>
            <Button onClick={enable} loading={busy} disabled={code.replace(/\s/g, "").length !== 6}>Turn on</Button>
          </div>
        )}
        {data.enabled && (
          <div className="space-y-3">
            <p className="text-sm text-ink/80">Recovery codes left: <strong>{data.recoveryLeft}</strong>.</p>
            <Field label="Current password"><PasswordInput autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
            <Field label="Code from your app"><Input inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" /></Field>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={regen} loading={busy} disabled={!pw || code.replace(/\s/g, "").length !== 6}>New recovery codes</Button>
              {!data.required ? <Button variant="outline" onClick={disable} loading={busy} disabled={!pw || code.replace(/\s/g, "").length !== 6}>Turn off</Button> : <p className="self-center text-xs text-ink/70">Required for your role. If you lose your phone, a platform admin can reset it.</p>}
            </div>
          </div>
        )}
      </Card>
            <FaceSettings />
                  <EmailChange />
                  <GoogleConnect />
      <p className="text-sm"><Link href={home} className="text-terracotta underline">Back to my account</Link> · <Link href="/forgot-password" className="text-terracotta underline">Reset password by email</Link></p>
    </main>
  );
}
export default function Page() { return <Suspense><Security /></Suspense>; }
