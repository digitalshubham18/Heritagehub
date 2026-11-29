import bcrypt from "bcryptjs";
import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { limit } from "@/lib/ratelimit";
import { disableTwoFactor, isManagerRole, managerTwoFactorRequired } from "@/lib/twofactor";
import { requireSecondFactor } from "@/lib/login";
import { audit } from "@/lib/audit";
import { User } from "@/models";

export const POST = handle(async (req) => {
  const me = await requireUser(undefined, { allowUnenrolled: true });
  if (managerTwoFactorRequired() && isManagerRole(me.role)) throw new ApiError(403, "Two-step sign-in is required for your role. Ask a platform admin if you need it reset because you lost your device.");
  const { password, code } = z.object({ password: z.string().min(1), code: z.string().trim().min(6).max(20) }).parse(await req.json());
  await limit("2fa-disable", [String(me._id)], 10, 900);
  const u: any = await User.findById(me._id).select("+passwordHash");
  if (!(await bcrypt.compare(password, u.passwordHash))) throw new ApiError(400, "Password is incorrect");
  await requireSecondFactor(u, code);
  await disableTwoFactor(me._id);
  if (me.role !== "tourist") await audit(me, "2fa.disable", "User", me._id, "Turned off two-step sign-in");
  return ok({ enabled: false });
});
export const dynamic = "force-dynamic";
