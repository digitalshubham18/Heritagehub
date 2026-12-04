"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { FaceCapture } from "@/components/face-capture";
import { api } from "@/lib/hooks";
import { Button, Field, Input, PasswordInput } from "@/components/ui";
import { AuthLink, AuthShell } from "@/components/auth-shell";

function Login() {
  const router = useRouter(); const next = useSearchParams().get("next");
  const [v, setV] = useState({ email: "", password: "" }); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const [challenge, setChallenge] = useState("");
    const [face, setFace] = useState(false);
   const [code, setCode] = useState("");
  function finish(r: any) {
    const home = r.user.role === "admin" || r.user.role === "operator" ? "/admin" : r.user.role === "staff" ? "/staff" : r.user.role === "guide" ? "/guide" : "/dashboard";
    const dest = r.mustEnrollTwoFactor ? "/account/security?required=1" : next || home;
    toast.success(`Welcome back, ${r.user.name.split(" ")[0]}`); router.push(dest); router.refresh();
  }
    async function faceLogin(d: number[][]) {
    setBusy(true); setErr("");
    try {
      const r = await api("/api/auth/face/login", { body: { email: v.email, descriptor: d[0] } });
      setFace(false);
      if (r.twoFactorRequired) { setChallenge(r.challenge); setBusy(false); return; }
      finish(r);
    } catch (e: any) { setErr(e.message); setFace(false); setBusy(false); }
  }
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const r = challenge ? await api("/api/auth/2fa/verify", { body: { challenge, code } }) : await api("/api/auth/login", { body: v });
      if (r.twoFactorRequired) { setChallenge(r.challenge); setBusy(false); return; }
      finish(r);
    } catch (e: any) { setErr(e.message); setBusy(false); if (e.status === 401 && challenge && /took too long/i.test(e.message)) { setChallenge(""); setCode(""); } }
  }
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to see your tickets, bookings and passes." footer={<p>New here? <AuthLink href="/register">Create an account</AuthLink></p>}>
      <form onSubmit={go} className="space-y-4" noValidate>
        {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{err}</p>}
                {face ? (
          <FaceCapture mode="verify" onCancel={() => setFace(false)} onDone={faceLogin} />
        ) : challenge ? (
          <>
            <p className="text-sm text-ink/80">Open your authenticator app and enter the 6-digit code for HeritageHub. Lost your phone? Use one of your recovery codes instead.</p>
            <Field label="Code"><Input inputMode="text" autoComplete="one-time-code" autoFocus value={code} onChange={(e) => setCode(e.target.value)} required placeholder="123456" /></Field>
            <Button type="submit" size="lg" className="w-full" loading={busy}>Verify and sign in</Button>
            <button type="button" className="w-full text-sm text-terracotta underline" onClick={() => { setChallenge(""); setCode(""); setErr(""); }}>Back</button>
          </>
        ) : (
          <>
            <Field label="Email"><Input type="email" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} required /></Field>
            <Field label="Password"><PasswordInput autoComplete="current-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} required /></Field>
            <Button type="submit" size="lg" className="w-full" loading={busy}>Sign in</Button>
                        <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => { if (!v.email) { setErr("Enter your email first, then choose face sign-in."); return; } setErr(""); setFace(true); }}>Sign in with face</Button>
            <p className="text-center text-sm"><AuthLink href="/forgot-password">Forgot your password?</AuthLink></p>
          </>
        )}
      </form>
      {/* <details className="mt-6 rounded-xl bg-ivory-100 p-3 text-xs text-ink/70"><summary className="cursor-pointer font-medium">Demo accounts (after seeding)</summary><ul className="mt-2 space-y-0.5 font-mono"><li>admin@heritagehub.test / Admin@123</li><li>operator1@heritagehub.test / Operator@123</li><li>staff@heritagehub.test / Staff@123</li><li>tourist@heritagehub.test / Tourist@123</li><li>guide@heritagehub.test / Guide@123</li></ul></details> */}
    </AuthShell>
  );
}
export default function Page() { return <Suspense><Login /></Suspense>; }
