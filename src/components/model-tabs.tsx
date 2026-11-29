"use client";
import { useState } from "react";
import { FallbackModel3D } from "./model-fallback";
import { ModelViewer } from "./model3d";

/** Sites with a real Sketchfab model get two views: the real model, and the clickable one that explains each part. Other sites show the clickable one. */
export function ModelTabs({ model, slug, type, name, cover }: { model?: any; slug: string; type: string; name: string; cover?: string }) {
  const [v, setV] = useState<"real" | "parts">(model ? "real" : "parts");
  return (
    <div className="space-y-3">
      {model && <div className="flex gap-2" role="tablist" aria-label="3D view">{([["real", "Real 3D model"], ["parts", "Explore the parts (tap to learn)"]] as const).map(([id, label]) => <button key={id} role="tab" aria-selected={v === id} onClick={() => setV(id)} className={`rounded-full border px-4 py-1.5 text-sm ${v === id ? "border-forest bg-forest text-ivory" : "border-forest/25 bg-white hover:bg-forest/10"}`}>{label}</button>)}</div>}
      {v === "real" && model ? <ModelViewer model={model} name={name} cover={cover} /> : <FallbackModel3D type={type} name={name} slug={slug} />}
    </div>
  );
}
