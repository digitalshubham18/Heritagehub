"use client";
import { useState } from "react";
import { Box } from "lucide-react";
import { sketchfabEmbed, type Model3D } from "@/lib/models3d";
import { photoUrl } from "@/lib/images";

/**
 * Interactive 3D model of the monument (Sketchfab viewer) with its credit. The heavy viewer is only fetched after a tap,
 * so the page stays fast; until then the real photo is shown as the cover.
 */
export function ModelViewer({ model, name, cover }: { model: Model3D; name: string; cover?: string }) {
  const [on, setOn] = useState(false);
  return (
    <section aria-label={`3D model of ${name}`} className="overflow-hidden rounded-3xl bg-forest-900 shadow-lift">
      <div className="relative h-80 w-full md:h-[30rem]">
        {on ? <iframe title={`3D model of ${name}`} src={sketchfabEmbed(model.id)} allow="autoplay; fullscreen; xr-spatial-tracking" allowFullScreen referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full border-0" />
          : <button type="button" onClick={() => setOn(true)} className="group absolute inset-0 flex items-center justify-center">
            {cover && /* eslint-disable-next-line @next/next/no-img-element */ <img src={photoUrl(cover, 800)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60 transition group-hover:opacity-75" referrerPolicy="no-referrer" />}
            <span className="relative flex items-center gap-2 rounded-full bg-ivory px-5 py-3 font-medium text-forest shadow-lift"><Box className="h-5 w-5" aria-hidden />Open interactive 3D model</span>
          </button>}
      </div>
      <p className="px-4 py-2 text-xs text-ivory/80">
        <a href={model.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">{model.title}</a> by {model.author}, licence: {model.license}.{model.note ? ` ${model.note}` : ""} Hosted on Sketchfab. Drag to rotate, scroll to zoom.
      </p>
    </section>
  );
}
