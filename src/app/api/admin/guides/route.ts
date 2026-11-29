import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { canAccessDestination, requireUser, scopeIds } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { Guide, User } from "@/models";

const schema = z.object({ destinationId: z.string(), name: z.string().trim().min(2).max(80), languages: z.array(z.string().trim().max(30)).max(8).default([]), bio: z.string().trim().max(400).optional(), priceMinor: z.number().int().min(0).max(5_000_000), phone: z.string().trim().max(20).optional(), active: z.boolean().default(true), email: z.string().trim().toLowerCase().email().optional(), password: z.string().min(8).max(100).optional() });

/** Creates the guide's own sign-in (role "guide") and links it, so that only this person can accept the guide's requests. */
async function makeLogin(name: string, phone: string | undefined, email: string, password: string) {
  if (await User.exists({ email })) throw new ApiError(409, "An account with this email already exists");
  return User.create({ name, email, phone, passwordHash: await bcrypt.hash(password, 10), role: "guide" });
}

export const GET = handle(async () => {
  const me = await requireUser(["admin", "operator"]);
  const sc = scopeIds(me);
  const items: any[] = await Guide.find(sc ? { destination: { $in: sc } } : {}).populate("destination", "name").populate("user", "email").sort({ name: 1 }).lean();
  return ok({ items: items.map((g) => ({ ...g, loginEmail: g.user?.email, user: undefined, hasLogin: !!g.user })) });
});
export const POST = handle(async (req) => {
  const me = await requireUser(["admin", "operator"]);
  const b = schema.parse(await req.json());
  if (!canAccessDestination(me, b.destinationId)) throw new ApiError(403, "Not allowed for this site");
  if (!!b.email !== !!b.password) throw new ApiError(400, "Give both an email and a password for the guide's sign-in, or leave both empty");
  const u: any = b.email && b.password ? await makeLogin(b.name, b.phone, b.email, b.password) : null;
  return ok({ guide: await Guide.create({ destination: b.destinationId, user: u?._id, name: b.name, languages: b.languages, bio: b.bio, priceMinor: b.priceMinor, phone: b.phone, active: b.active }) }, 201);
});
export const PATCH = handle(async (req) => {
  const me = await requireUser(["admin", "operator"]);
  const b = schema.partial().extend({ id: z.string() }).parse(await req.json());
  const g: any = await Guide.findById(b.id);
  if (!g || !canAccessDestination(me, g.destination)) throw new ApiError(404, "Guide not found");
  for (const k of ["name", "languages", "bio", "priceMinor", "phone", "active"] as const) if (b[k] !== undefined) g[k] = b[k];
  if (b.email && b.password && !g.user) { const u: any = await makeLogin(g.name, g.phone, b.email, b.password); g.user = u._id; } // give an existing guide a sign-in
  await g.save();
  return ok({ guide: g });
});
export const DELETE = handle(async (req) => {
  const me = await requireUser(["admin", "operator"]);
  const g: any = await Guide.findById(req.nextUrl.searchParams.get("id"));
  if (!g || !canAccessDestination(me, g.destination)) throw new ApiError(404, "Guide not found");
  g.active = false; await g.save(); // kept for the history of earlier requests
  return ok({ ok: true });
});
