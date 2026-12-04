import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { checkPassword } from "@/lib/login";
import { User } from "@/models";
// import { consistent, descriptorSchema, faceAllowed, removeFace, saveFace } from "@/lib/face";
import { consistent, descriptorSchema, faceAllowed, faceUsedByAnother, removeFace, saveFace } from "@/lib/face";
import { audit } from "@/lib/audit";

export const GET = handle(async () => {
  const me = await requireUser();
  const u: any = await User.findById(me._id).select("face.enabled face.enabledAt").lean();
  return ok({ enabled: !!u?.face?.enabled, enabledAt: u?.face?.enabledAt, allowed: faceAllowed(me.role) });
});

const enrol = z.object({ password: z.string().min(1).max(200), descriptors: z.array(descriptorSchema).min(3).max(5) });
export const POST = handle(async (req) => {
  const me = await requireUser();
  if (!faceAllowed(me.role)) throw new ApiError(403, "Face sign-in is not available for admin and operator accounts.");
  const b = enrol.parse(await req.json());
  await checkPassword(req, me.email, b.password); // must prove it is really them before a face is stored
  if (!consistent(b.descriptors)) throw new ApiError(422, "The scans did not look like the same face. Try again in good, even light.");
    if (await faceUsedByAnother(me._id, b.descriptors)) {
    await audit(me, "face.duplicate", "User", me._id, "Tried to enrol a face that is already registered to another account");
    throw new ApiError(409, "This face is already registered to another account. One person can have only one account with face sign-in.");
  }
  await saveFace(me._id, b.descriptors);
  return ok({ enabled: true }, 201);
});

export const DELETE = handle(async (req) => {
  const me = await requireUser();
  const { password } = z.object({ password: z.string().min(1).max(200) }).parse(await req.json());
  await checkPassword(req, me.email, password);
  await removeFace(me._id);
  return ok({ enabled: false });
});
export const dynamic = "force-dynamic";