"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, useApi } from "@/lib/hooks";
import { Button, Card, ErrorState, Field, Input, PageSkeleton, Select } from "@/components/ui";
import { ModelViewer } from "@/components/model3d";
import { MODELS_3D } from "@/lib/models3d";

const LICENSES = ["CC BY", "CC0", "CC BY-SA", "Own or permission granted"];
const idOf = (s: string) => { const m = s.match(/([0-9a-f]{32})/i); return m ? m[1].toLowerCase() : ""; };

export default function Models3D() {
  const dests = useApi<any>("/api/destinations?all=1"), list = useApi<any>("/api/admin/models3d");
  const [f, setF] = useState({ slug: "", url: "", title: "", author: "", license: "CC BY", note: "" }), [busy, setBusy] = useState(false), [preview, setPreview] = useState(false);
  const set = (k: string, v: string) => { setF((x) => ({ ...x, [k]: v })); if (k === "url") setPreview(false); };
  async function save() {
    setBusy(true);
    try { await api("/api/admin/models3d", { body: f }); toast.success("3D model saved"); setF({ slug: "", url: "", title: "", author: "", license: "CC BY", note: "" }); setPreview(false); list.reload(); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  async function remove(slug: string) { if (!window.confirm("Remove this 3D model from the site page?")) return; try { await api(`/api/admin/models3d?slug=${encodeURIComponent(slug)}`, { method: "DELETE" }); list.reload(); } catch (e: any) { toast.error(e.message); } }
  async function restore(slug: string) { try { await api(`/api/admin/models3d?slug=${encodeURIComponent(slug)}&restore=1`, { method: "DELETE" }); toast.success("Built-in model restored"); list.reload(); } catch (e: any) { toast.error(e.message); } }
  const id = idOf(f.url), name = (dests.data?.items || []).find((d: any) => d.slug === f.slug)?.name || "this site";
  if (dests.loading || list.loading) return <PageSkeleton />;
  if (dests.error || list.error) return <ErrorState message={String(dests.error || list.error)} onRetry={() => { dests.reload(); list.reload(); }} />;
  return (
    <div className="space-y-5">
      <h1 className="text-3xl">3D models</h1>
      <p className="max-w-3xl text-sm text-ink/75">Add an interactive 3D model to a destination page. Open the model on sketchfab.com, check that it is the right monument and that its licence allows commercial use (CC BY, CC BY-SA or CC0; not NonCommercial or NoDerivatives), then paste its address here. The creator&apos;s name and licence are shown under the model on the page, as the licence requires.</p>
      <Card className="space-y-4 p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Destination"><Select value={f.slug} onChange={(e) => set("slug", e.target.value)}><option value="">Choose a site</option>{(dests.data?.items || []).map((d: any) => <option key={d.slug} value={d.slug}>{d.name}</option>)}</Select></Field>
          <Field label="Sketchfab model address"><Input value={f.url} onChange={(e) => set("url", e.target.value)} placeholder="https://sketchfab.com/3d-models/..." /></Field>
          <Field label="Model title"><Input value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
          <Field label="Creator name"><Input value={f.author} onChange={(e) => set("author", e.target.value)} /></Field>
          <Field label="Licence"><Select value={f.license} onChange={(e) => set("license", e.target.value)}>{LICENSES.map((l) => <option key={l}>{l}</option>)}</Select></Field>
          <Field label="Note (optional)" hint="For example: Artist's reconstruction, not a scan"><Input value={f.note} onChange={(e) => set("note", e.target.value)} maxLength={160} /></Field>
        </div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!id} onClick={() => setPreview(true)}>Preview</Button><Button loading={busy} disabled={!f.slug || !id || !f.title || !f.author} onClick={save}>Save</Button></div>
        {preview && id && <ModelViewer model={{ provider: "sketchfab", id, title: f.title || "Model", author: f.author || "Creator", license: f.license, sourceUrl: `https://sketchfab.com/3d-models/${id}`, note: f.note }} name={name} />}
      </Card>
      <Card className="p-5"><h2 className="text-xl">Models in use</h2>
        <ul className="mt-3 divide-y divide-forest/10 text-sm">
          {list.data.items.map((m: any) => <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><strong>{m.slug}</strong>: {m.title} by {m.author} ({m.license})</span><Button size="sm" variant="outline" onClick={() => remove(m.slug)}>Remove</Button></li>)}
          {Object.entries(MODELS_3D).filter(([s]) => !list.data.items.some((m: any) => m.slug === s)).map(([s, m]) => { const gone = (list.data.hidden || []).includes(s); return (
            <li key={s} className="flex flex-wrap items-center justify-between gap-2 py-2 text-ink/70"><span><strong>{s}</strong>: {m.title} by {m.author} ({m.license}), built in.{gone ? " Removed from the site." : " Saving a model for this site replaces it."}</span>
              {gone ? <Button size="sm" variant="outline" onClick={() => restore(s)}>Restore</Button> : <Button size="sm" variant="outline" onClick={() => remove(s)}>Remove</Button>}</li>); })}
          {!list.data.items.length && !Object.keys(MODELS_3D).length && <li className="py-2 text-ink/60">None yet.</li>}
        </ul></Card>
    </div>
  );
}