import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { createSession, readChallenge } from "@/lib/auth";
import { requireSecondFactor } from "@/lib/login";
import { User } from "@/models";
import { needsEnrollment } from "@/lib/twofactor";

/** Second step of web sign-in: the challenge from the password step plus a code from the authenticator app (or a recovery code). */
export const POST = handle(async (req) => {
  const { challenge, code } = z.object({ challenge: z.string().min(10), code: z.string().trim().min(6).max(20) }).parse(await req.json());
  const uid = await readChallenge(challenge);
  const user: any = await User.findById(uid);
  if (!user || !user.active) throw new ApiError(401, "Please sign in again.");
  await requireSecondFactor(user, code);
  const s = await createSession(user);
  return ok({ ...s, user: { id: user._id, name: user.name, role: user.role }, mustEnrollTwoFactor: needsEnrollment(user) });
});
export const dynamic = "force-dynamic";
