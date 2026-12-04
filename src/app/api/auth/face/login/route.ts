import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { createSession, issueChallenge } from "@/lib/auth";
import { clearLimit, clientIp, limit } from "@/lib/ratelimit";
import { needsEnrollment } from "@/lib/twofactor";
import { descriptorSchema, faceAllowed, faceMatches } from "@/lib/face";
import { User } from "@/models";

const schema = z.object({ email: z.string().trim().toLowerCase().email(), descriptor: descriptorSchema });
export const POST = handle(async (req) => {
  const { email, descriptor } = schema.parse(await req.json());
  const ip = clientIp(req);
  await limit("face-ip", [ip], 40, 900);
  await limit("face-acct", [`${ip}:${email}`], 5, 900);
  const user: any = await User.findOne({ email });
  const good = user && user.active && faceAllowed(user.role) && (await faceMatches(user._id, descriptor));
  if (!good) throw new ApiError(401, "Face not recognised. Try again in good light, or sign in with your password.");
  await clearLimit("face-acct", `${ip}:${email}`);
  // Face replaces only the password step. Two-step codes still apply if the account has them.
  if (user.twoFactor?.enabled) return ok({ twoFactorRequired: true, challenge: await issueChallenge(user) });
  const s = await createSession(user);
  return ok({ ...s, user: { id: user._id, name: user.name, role: user.role }, mustEnrollTwoFactor: needsEnrollment(user) });
});
export const dynamic = "force-dynamic";