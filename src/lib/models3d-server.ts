import { Model3DDoc } from "@/models";
import { MODELS_3D, type Model3D } from "./models3d";

/** The 3D model for a destination: the admin-managed one if there is one, nothing if an admin removed the built-in, otherwise the built-in default. */
export async function model3dForSlug(slug: string): Promise<Model3D | null> {
  const d: any = await Model3DDoc.findOne({ slug }).lean().catch(() => null);
  if (d) return d.active === false ? null : { provider: "sketchfab", id: d.modelId, title: d.title, author: d.author, license: d.license, sourceUrl: d.sourceUrl, note: d.note };
  return MODELS_3D[slug] || null;
}