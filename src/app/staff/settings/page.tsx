"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, useApi, useUser } from "@/lib/hooks";
import { Button, Card, Field, Input, PageSkeleton, PasswordInput } from "@/components/ui";

function Account({ user, reload }: { user: any; reload: () => void }) {
  const [v, setV] = useState({ name: "", phone: "", currentPassword: "", newPassword: "" }), [busy, setBusy] = useState(false), [errs, setErrs] = useState<any>({});
  useEffect(() => { setV((p) => ({ ...p, name: user.name, phone: user.phone || "" })); }, [user]);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErrs({});
    const body: any = { name: v.name, phone: v.phone };
    if (v.newPassword) { body.newPassword = v.newPassword; body.currentPassword = v.currentPassword; }
    try { await api("/api/profile", { method: "PATCH", body }); toast.success("Saved"); setV((p) => ({ ...p, currentPassword: "", newPassword: "" })); reload(); }
    catch (e: any) { setErrs(e.issues || {}); toast.error(e.message); } finally { setBusy(false); }
  }
  return (
    <Card className="p-5"><h2 className="text-lg">My account</h2>
      <p className="mt-1 text-sm text-ink/70">Signed in as <b>{user.email}</b> (gate staff).</p>
      <form onSubmit={save} className="mt-4 grid max-w-xl gap-4" noValidate>
        <Field label="Full name" error={errs.name?.[0]}><Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
        <Field label="Phone"><Input inputMode="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>
        <fieldset className="grid gap-4 border-t border-forest/15 pt-4"><legend className="font-medium">Change password</legend>
          <Field label="Current password"><PasswordInput autoComplete="current-password" value={v.currentPassword} onChange={(e) => setV({ ...v, currentPassword: e.target.value })} /></Field>
          <Field label="New password" error={errs.newPassword?.[0]} hint="At least 8 characters"><PasswordInput autoComplete="new-password" value={v.newPassword} onChange={(e) => setV({ ...v, newPassword: e.target.value })} /></Field>
        </fieldset>
        <div><Button type="submit" loading={busy}>Save changes</Button></div>
      </form></Card>
  );
}

function SignIn() {
  const { data } = useApi<any>("/api/auth/2fa");
  return (
    <Card className="space-y-2 p-5"><h2 className="text-lg">Sign-in security</h2>
      <p className="text-sm text-ink/70">Two-step sign-in is <b>{data?.enabled ? "on" : "off"}</b>. Add it or change it for extra protection.</p>
      <Link href="/account/security" className="inline-block text-sm text-terracotta underline">Manage two-step sign-in{" "}{"and face sign-in"}</Link>
    </Card>
  );
}

export default function StaffSettings() {
  const { user, loading, reload } = useUser();
  if (loading || !user) return <PageSkeleton />;
  return (
    <div className="space-y-5"><h1 className="text-3xl">Settings</h1>
      <Account user={user} reload={reload} />
      <SignIn />
      <Card className="p-5"><h2 className="text-lg">Language and help</h2><p className="mt-1 text-sm text-ink/70">Switch between English and हिन्दी using the language link at the bottom of the left menu. For shift or roster problems, ask your manager.</p></Card>
    </div>
  );
}