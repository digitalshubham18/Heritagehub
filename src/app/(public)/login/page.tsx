"use client";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { FaceCapture } from "@/components/face-capture";
import { api } from "@/lib/hooks";
import { Button, Field, Input, PasswordInput } from "@/components/ui";
import { GoogleButton, OrDivider } from "@/components/google-button";
import { AuthLink, AuthShell } from "@/components/auth-shell";

function Login() {
  const router = useRouter(); const next = useSearchParams().get("next");
  const [v, setV] = useState({ email: "", password: "" }); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const [challenge, setChallenge] = useState("");
    const gRan = useRef(false);
  useEffect(() => {
    const err = new URLSearchParams(window.location.search).get("google_error");
    if (err) setErr(({ exists: "An account with this email already exists. Sign in with your password, then connect Google in Account security.", blocked: "Google sign-in is only for visitor accounts.", off: "Google sign-in is not set up yet.", taken: "That Google account is already connected to another account." } as Record<string, string>)[err] || "Google sign-in did not work. Please try again or use your password.");
    const m = window.location.hash.match(/google=([\w.-]+)/);
    if (m && !gRan.current) {
      gRan.current = true;
      history.replaceState(null, "", window.location.pathname + window.location.search); // keep the one-time ticket out of history
      setBusy(true);
      api("/api/auth/google/complete", { body: { ticket: m[1] } })
        .then((r) => { if (r.twoFactorRequired) { setChallenge(r.challenge); setBusy(false); } else finish(r); })
        .catch((e) => { setErr(e.message); setBusy(false); });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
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
            {!challenge && <><GoogleButton next={next} /><OrDivider /></>}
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
                        {/* <a href={`/api/auth/google/start${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="flex w-full items-center justify-center gap-2 rounded-lg border border-forest/20 bg-white px-4 py-3 text-sm font-medium text-ink hover:bg-forest-50">
              <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" /><path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" /></svg>
              Continue with Google
            </a> */}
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
