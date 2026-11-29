import { handle, ok } from "@/lib/api";
import { createSession, issueChallenge } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import { checkPassword } from "@/lib/login";
import { needsEnrollment } from "@/lib/twofactor";

export const POST = handle(async (req) => {
  const { email, password } = loginSchema.parse(await req.json());
  const user = await checkPassword(req, email, password);
  // Accounts with two-step sign-in get no session yet: only a short-lived challenge to exchange at /api/auth/2fa/verify.
  if (user.twoFactor?.enabled) return ok({ twoFactorRequired: true, challenge: await issueChallenge(user) });
  const s = await createSession(user);
  return ok({ ...s, user: { id: user._id, name: user.name, role: user.role }, mustEnrollTwoFactor: needsEnrollment(user) });
});
export const dynamic = "force-dynamic";
