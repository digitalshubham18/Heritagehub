"use client";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/hooks";
import { AuthShell } from "@/components/auth-shell";

function Confirm() {
  const token = useSearchParams().get("token") || "";
  const [state, setState] = useState<"working" | "done" | "signin" | "error">("working"), [msg, setMsg] = useState(""), ran = useRef(false);
  useEffect(() => {
    if (ran.current) return; ran.current = true; // the link works once, so never run twice
    if (!token) { setState("error"); setMsg("This link is incomplete."); return; }
    api("/api/auth/email/confirm", { body: { token } }).then((r) => { setMsg(r.email); setState("done"); })
      .catch((e) => { if (e.status === 401) setState("signin"); else { setMsg(e.message); setState("error"); } });
  }, [token]);
  const next = encodeURIComponent(`/confirm-email?token=${token}`);
  return (
    <AuthShell title="Confirm new email" subtitle="Finishing your email change.">
      {state === "working" && <p className="text-sm">Confirming…</p>}
      {state === "done" && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Done. Your email is now <b>{msg}</b>. Sign in with it from now on. Your other devices were signed out.</p>}
      {state === "signin" && <p className="text-sm">Please <Link className="underline" href={`/login?next=${next}`}>sign in</Link> to the account you asked the change for, then this page will confirm it.</p>}
      {state === "error" && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{msg}</p>}
    </AuthShell>
  );
}
export default function Page() { return <Suspense><Confirm /></Suspense>; }