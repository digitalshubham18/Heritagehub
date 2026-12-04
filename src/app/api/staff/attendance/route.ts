import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { attendanceStatus, clockIn, clockOut } from "@/lib/attendance";
import { audit } from "@/lib/audit";
import { descriptorSchema, faceMatches, hasFace } from "@/lib/face";
import { limit } from "@/lib/ratelimit";

/** Am I clocked in, and what are my shifts today? */
export const GET = handle(async () => ok(await attendanceStatus(await requireUser(["staff"]))));
const schema = z.object({ action: z.enum(["in", "out"]), destinationId: z.string().optional(), descriptor: descriptorSchema.optional() });
export const POST = handle(async (req) => {
  const me = await requireUser(["staff"]);
  const b = schema.parse(await req.json());
  // Staff who enrolled a face must pass the face check. Set REQUIRE_FACE_ATTENDANCE=true to force everyone to enrol.
  const enrolled = await hasFace(me._id);
  if (enrolled || process.env.REQUIRE_FACE_ATTENDANCE === "true") {
    if (!enrolled) throw new ApiError(403, "Set up face check first (Account security), then clock in or out.");
    await limit("face-clock", [String(me._id)], 10, 600);
    if (!b.descriptor || !(await faceMatches(me._id, b.descriptor))) throw new ApiError(401, "Face did not match. Try again in good light.");
    await audit(me, "attendance.face", "User", me._id, `Face check passed for clock ${b.action}`);
  }
  if (b.action === "out") return ok({ attendance: await clockOut(me) });
  if (!b.destinationId) throw new ApiError(400, "Choose the site you're at");
  return ok(await clockIn(me, b.destinationId), 201);
});
export const dynamic = "force-dynamic";