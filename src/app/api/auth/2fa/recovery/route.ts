import bcrypt from "bcryptjs";
import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { limit } from "@/lib/ratelimit";
import { regenerateRecovery } from "@/lib/twofactor";
import { requireSecondFactor } from "@/lib/login";
import { User } from "@/models";

/** Issues a fresh set of recovery codes (the old set stops working). Needs the password and a current app code. */
export const POST = handle(async (req) => {
  const me = await requireUser(undefined, { allowUnenrolled: true });
  const { password, code } = z.object({ password: z.string().min(1), code: z.string().trim().min(6).max(8) }).parse(await req.json());
  await limit("2fa-recovery", [String(me._id)], 10, 900);
  const u: any = await User.findById(me._id).select("+passwordHash twoFactor.enabled");
  if (!u.twoFactor?.enabled) throw new ApiError(400, "Turn on two-step sign-in first.");
  if (!(await bcrypt.compare(password, u.passwordHash))) throw new ApiError(400, "Password is incorrect");
  await requireSecondFactor(u, code);
  return ok({ recoveryCodes: await regenerateRecovery(me._id) });
});
export const dynamic = "force-dynamic";
