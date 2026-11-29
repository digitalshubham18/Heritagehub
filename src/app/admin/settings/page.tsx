"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, useApi, useUser } from "@/lib/hooks";
import { Button, Card, ErrorState, Field, Input, PageSkeleton, PasswordInput } from "@/components/ui";
import { GST_PCT, PLATFORM_FEE_PCT } from "@/lib/pricing";

/** Settings for the person signed in as admin or operator: their own account, sign-in security and (for admins) platform charges. Rules for each heritage site live under Site rules. */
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
      <p className="mt-1 text-sm text-ink/70">Signed in as <b>{user.email}</b> ({user.role === "admin" ? "platform administrator" : "operator"}).</p>
      <form onSubmit={save} className="mt-4 grid max-w-xl gap-4" noValidate>
        <Field label="Full name" error={errs.name?.[0]}><Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
        <Field label="Phone"><Input inputMode="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>
        <fieldset className="grid gap-4 border-t border-forest/15 pt-4"><legend className="font-medium">Change password</legend>
          <Field label="Current password"><PasswordInput autoComplete="current-password" value={v.currentPassword} onChange={(e) => setV({ ...v, currentPassword: e.target.value })} /></Field>
          <Field label="New password" error={errs.newPassword?.[0]} hint="At least 8 characters"><PasswordInput autoComplete="new-password" value={v.newPassword} onChange={(e) => setV({ ...v, newPassword: e.target.value })} /></Field></fieldset>
        <div><Button type="submit" loading={busy}>Save changes</Button></div>
      </form></Card>
  );
}

function Security() {
  const { data, error, reload } = useApi<any>("/api/auth/2fa");
  const [pw, setPw] = useState(""), [code, setCode] = useState(""), [busy, setBusy] = useState(false), [off, setOff] = useState(false);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <PageSkeleton />;
  async function turnOff() {
    setBusy(true);
    try { await api("/api/auth/2fa/disable", { body: { password: pw, code } }); toast.success("Two-step sign-in is off"); setOff(false); setPw(""); setCode(""); reload(); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  return (
    <Card className="space-y-3 p-5"><div className="flex items-center justify-between gap-3"><h2 className="text-lg">Two-step sign-in</h2>
      <span className={`rounded-full px-3 py-1 text-xs ${data.enabled ? "bg-forest-50 text-forest" : "bg-stone-100 text-ink/70"}`}>{data.enabled ? "On" : "Off"}</span></div>
      {!data.enabled && <><p className="text-sm text-ink/80">Adds a 6-digit code from an authenticator app after your password.</p><Link href="/account/security" className="inline-block"><Button>Turn on</Button></Link></>}
      {data.enabled && (<>
        <p className="text-sm text-ink/80">Recovery codes left: <b>{data.recoveryLeft}</b>.</p>
        {data.required ? (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The platform requires two-step sign-in for admins and operators, so it cannot be turned off here. To allow turning it off, set <code>REQUIRE_MANAGER_2FA=false</code> in the server settings. If you lost your phone, another admin can reset it.</p>
        ) : !off ? (
          <div className="flex flex-wrap gap-2"><Link href="/account/security"><Button variant="outline">New recovery codes</Button></Link><Button variant="outline" onClick={() => setOff(true)}>Turn off</Button></div>
        ) : (
          <div className="max-w-sm space-y-3"><p className="text-sm">Confirm with your password and a current code from your app (or a recovery code).</p>
            <Field label="Current password"><PasswordInput autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
            <Field label="Code"><Input inputMode="numeric" autoComplete="one-time-code" maxLength={20} value={code} onChange={(e) => setCode(e.target.value)} /></Field>
            <div className="flex gap-2"><Button variant="danger" loading={busy} disabled={!pw || code.trim().length < 6} onClick={turnOff}>Turn off two-step sign-in</Button><Button variant="ghost" onClick={() => setOff(false)}>Cancel</Button></div></div>)}
      </>)}
    </Card>
  );
}

function EmailTest() {
  const [busy, setBusy] = useState(false), [res, setRes] = useState<any>(null);
  async function run() { setBusy(true); setRes(null); try { setRes(await api("/api/admin/email-test", { body: {} })); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); } }
  return (
    <Card className="space-y-3 p-5"><h2 className="text-lg">Email delivery</h2>
      <p className="text-sm text-ink/80">Sends a test email to your own address and shows which provider delivered it, or why each one failed.</p>
      <Button variant="outline" loading={busy} onClick={run}>Send test email to me</Button>
      {res && (<div role="status" className="space-y-1 text-sm">
        <p className={res.ok ? "font-medium text-forest" : "font-medium text-red-800"}>{res.ok ? `Sent to ${res.to} using ${res.provider}. Check the inbox and the spam folder.` : res.configured ? "Not delivered. Details:" : "No email provider is set up (BREVO_API_KEY, RESEND_API_KEY or SMTP_*)."}</p>
        <ul className="list-disc pl-5">{res.tried.map((t: any, i: number) => <li key={i}><b>{t.provider}</b>: {t.ok ? "accepted" : t.error}</li>)}</ul></div>)}
    </Card>);
}

export default function Settings() {
  const { user, loading, reload } = useUser();
  if (loading || !user) return <PageSkeleton />;
  return (
    <div className="space-y-5"><h1 className="text-3xl">Settings</h1>
      <Account user={user} reload={reload} />
      <Security />
      {user.role === "admin" && <EmailTest />}
      {user.role === "admin" && <Card className="p-5 text-sm"><h2 className="text-lg">Platform charges</h2><p className="mt-2">Convenience fee: {PLATFORM_FEE_PCT}% of ticket value, plus {GST_PCT}% GST on that fee. Held seats are released after 10 minutes without payment (UPI payments waiting for a manager keep the seats longer). These values are set in <code>src/lib/pricing.ts</code> and the <code>BOOKING_HOLD_MINUTES</code> and <code>UPI_VERIFY_HOLD_MINUTES</code> environment variables.</p></Card>}
      {user.role === "operator" && <Card className="p-5 text-sm"><h2 className="text-lg">Your sites</h2><p className="mt-2">Crowd levels, capacity and refund rules for the sites you manage are under <Link href="/admin/site-rules" className="text-terracotta underline">Site rules</Link>. UPI payee details are under <Link href="/admin/parking" className="text-terracotta underline">Parking</Link>.</p></Card>}
      {user.role === "admin" && <p className="text-sm text-ink/70">Per-site rules (crowd levels, capacity, refund policy) are under <Link href="/admin/site-rules" className="text-terracotta underline">Site rules</Link>.</p>}
    </div>
  );
}
