/**
 * Freely licensed 3D models shown in the "3D model" tab of a destination (keyed by destination slug).
 * Only add a model whose licence allows reuse AND that you have opened to check it is the right monument.
 * The credit is displayed under the viewer because the Creative Commons Attribution licence requires it.
 * To add one: open the model on Sketchfab, copy the 32-character id from its address, and add a row below.
 */
export type Model3D = { provider: "sketchfab"; id: string; title: string; author: string; license: string; sourceUrl: string; note?: string };

export const MODELS_3D: Record<string, Model3D> = {
  "taj-mahal": {
    provider: "sketchfab", id: "82ed9638a1f24d24b7bd301e3bcff57a", title: "3D Taj mahal", author: "Mihir (hacked909)",
    license: "CC Attribution", sourceUrl: "https://sketchfab.com/3d-models/3d-taj-mahal-82ed9638a1f24d24b7bd301e3bcff57a",
    note: "Artist's 3D reconstruction, not a survey scan.",
  },
  "red-fort": {
    provider: "sketchfab", id: "2ad9ae0a1b524a37a2c3ab245b0e5423", title: "Red Fort Model", author: "vfx_review (@theankitempire)",
    license: "CC Attribution", sourceUrl: "https://sketchfab.com/3d-models/red-fort-model-2ad9ae0a1b524a37a2c3ab245b0e5423",
    note: "Artist's model, not a survey scan. It is detailed (about 970,000 triangles), so it can load slowly on older phones.",
  },
  "qutub-minar": {
    provider: "sketchfab", id: "8777afc0c80549d1abb7c0f28832bb4b", title: "Qutubminar", author: "popingo",
    license: "CC Attribution", sourceUrl: "https://sketchfab.com/3d-models/qutubminar-8777afc0c80549d1abb7c0f28832bb4b",
    note: "Artist's low-poly model of the tower, not a survey scan.",
  },
  "vittala-temple-hampi": {
    provider: "sketchfab", id: "1e8e9212dc874323af8d21c14d553f85", title: "Hampi Chariot - Momento of Honor", author: "Enormous",
    license: "CC Attribution", sourceUrl: "https://sketchfab.com/3d-models/hampi-chariot-momento-of-honor-1e8e9212dc874323af8d21c14d553f85",
    note: "Shows the Stone Chariot of the Vittala Temple only (a stylised artist's model), not the whole temple.",
  },
};
export const model3dFor = (slug: string) => MODELS_3D[slug];
/** Embed address; the viewer starts only after the visitor taps it, so it costs nothing on page load. */
export const sketchfabEmbed = (id: string) => `https://sketchfab.com/models/${id}/embed?autostart=1&ui_theme=dark&ui_infos=0&ui_watermark=0&dnt=1`;

/** Pulls the 32-character Sketchfab id out of a pasted model address or embed link. */
export function sketchfabIdFrom(input: string): string | null {
  const s = String(input || "").trim();
  if (/^[0-9a-f]{32}$/i.test(s)) return s.toLowerCase();
  try { const u = new URL(s); if (u.hostname !== "sketchfab.com" && u.hostname !== "www.sketchfab.com") return null; const m = u.pathname.match(/([0-9a-f]{32})(?:\/|$)/i); return m ? m[1].toLowerCase() : null; } catch { return null; }
}
