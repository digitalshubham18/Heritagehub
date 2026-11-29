"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, useApi } from "@/lib/hooks";
import { Button, Card, ErrorState, Field, Input, PageSkeleton } from "@/components/ui";
import { inr } from "@/lib/utils";

export default function GuideProfile() {
  const me = useApi<any>("/api/guide/me");
  const [f, setF] = useState({ phone: "", bio: "", languages: "" }), [busy, setBusy] = useState(false);
  useEffect(() => { const g = me.data?.guide; if (g) setF({ phone: g.phone || "", bio: g.bio || "", languages: (g.languages || []).join(", ") }); }, [me.data]);
  if (me.error) return <ErrorState message={me.error} onRetry={me.reload} />;
  if (!me.data) return <PageSkeleton />;
  const g = me.data.guide;
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await api("/api/guide/me", { method: "PATCH", body: { phone: f.phone, bio: f.bio, languages: f.languages.split(",").map((x) => x.trim()).filter(Boolean) } }); toast.success("Profile saved"); me.reload(); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  return (
    <div className="space-y-5"><h1 className="text-3xl">My profile</h1>
      <Card className="max-w-xl p-5">
        <p className="text-sm text-ink/70">Site: <b>{g.destination?.name}</b> · Fee for one group: <b>{inr(g.priceMinor)}</b> (set by the site operator) · Sign-in: {me.data.email}</p>
        <form onSubmit={save} className="mt-4 space-y-3">
          <Field label="Phone (shown to a visitor after you accept)"><Input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="Languages" hint="Comma separated"><Input value={f.languages} onChange={(e) => setF({ ...f, languages: e.target.value })} /></Field>
          <Field label="Short bio"><Input maxLength={400} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field>
          <Button type="submit" loading={busy}>Save</Button>
        </form>
      </Card>
    </div>
  );
}
