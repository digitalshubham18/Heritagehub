import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Destination, Model3DDoc } from "@/models";
import { MODELS_3D,sketchfabIdFrom } from "@/lib/models3d";
import { audit } from "@/lib/audit";


/** Platform admins only: a wrong licence or a wrong monument is shown to every visitor, so operators cannot change it. */
const schema = z.object({
  slug: z.string().trim().min(1),
  url: z.string().trim().min(1, "Paste the Sketchfab model address"),
  title: z.string().trim().min(2, "Enter the model's title").max(120),
  author: z.string().trim().min(2, "Enter the creator's name (the licence requires crediting them)").max(120),
  license: z.enum(["CC0", "CC BY", "CC BY-SA", "Own or permission granted"], { errorMap: () => ({ message: "Choose a licence that allows commercial use" }) }),
  note: z.string().trim().max(160).optional(),
});

export const GET = handle(async () => {
  await requireUser(["admin"]);
  const all: any[] = await Model3DDoc.find({}).sort({ updatedAt: -1 }).lean();
  const items = all.filter((m) => m.active !== false);
  return ok({
    items: items.map((m) => ({ id: m._id, slug: m.slug, modelId: m.modelId, title: m.title, author: m.author, license: m.license, sourceUrl: m.sourceUrl, note: m.note, active: m.active })),
    hidden: all.filter((m) => m.active === false).map((m) => m.slug), // built-in models an admin removed
  });
});

export const POST = handle(async (req) => {
  const me = await requireUser(["admin"]);
  const b = schema.parse(await req.json());
  const id = sketchfabIdFrom(b.url);
  if (!id) throw new ApiError(400, "That is not a Sketchfab model address. Open the model on sketchfab.com and copy the page address.");
  if (!(await Destination.exists({ slug: b.slug }))) throw new ApiError(404, "Destination not found");
  const doc: any = await Model3DDoc.findOneAndUpdate({ slug: b.slug }, { slug: b.slug, provider: "sketchfab", modelId: id, title: b.title, author: b.author, license: b.license, sourceUrl: `https://sketchfab.com/3d-models/${id}`, note: b.note || undefined, active: true, addedBy: me._id }, { upsert: true, new: true, setDefaultsOnInsert: true }).lean();
  await audit(me, "model3d.set", "Destination", b.slug, `Set 3D model for ${b.slug}: ${b.title} (${b.license})`, { modelId: id });
  return ok({ id: doc._id });
});

export const DELETE = handle(async (req) => {
  const me = await requireUser(["admin"]);
  const sp = req.nextUrl.searchParams, slug = sp.get("slug") || "";
  if (sp.get("restore") === "1") { // bring a removed built-in model back
    await Model3DDoc.deleteOne({ slug, active: false });
    await audit(me, "model3d.restore", "Destination", slug, `Restored the built-in 3D model for ${slug}`);
    return ok({ restored: true });
  }
  const r = await Model3DDoc.deleteOne({ slug });
  if (MODELS_3D[slug]) {
    // Built-in models live in code, so removing one stores a "hidden" marker instead.
    await Model3DDoc.create({ slug, modelId: "hidden", title: "hidden", author: "hidden", license: "CC0", sourceUrl: "hidden", active: false, addedBy: me._id });
  } else if (!r.deletedCount) throw new ApiError(404, "No managed model for that site");
  await audit(me, "model3d.remove", "Destination", slug, `Removed the 3D model for ${slug}`);
  return ok({ removed: true });
});
export const dynamic = "force-dynamic";
