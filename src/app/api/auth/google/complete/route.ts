import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { createSession, issueChallenge, readPurpose } from "@/lib/auth";
import { clientIp, limit } from "@/lib/ratelimit";
import { needsEnrollment } from "@/lib/twofactor";
import { User } from "@/models";

export const POST = handle(async (req) => {
  await limit("google-complete", [clientIp(req)], 20, 600);
  const { ticket } = z.object({ ticket: z.string().min(20).max(1500) }).parse(await req.json());
  const t = await readPurpose(ticket, "google");
  if (!t?.sub) throw new ApiError(401, "Your Google sign-in took too long. Please try again.");
  await limit("google-ticket", [ticket.slice(-24)], 1, 130); // each ticket works once
  const user: any = await User.findById(t.sub);
  if (!user || !user.active || user.role !== "tourist") throw new ApiError(403, "This account can't sign in with Google.");
  if (user.twoFactor?.enabled) return ok({ twoFactorRequired: true, challenge: await issueChallenge(user) }); // two-step code still applies
  const s = await createSession(user);
  return ok({ ...s, user: { id: user._id, name: user.name, role: user.role }, mustEnrollTwoFactor: needsEnrollment(user) });
});
export const dynamic = "force-dynamic";