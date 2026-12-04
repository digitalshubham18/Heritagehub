import { z } from "zod";
import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { checkPassword, requireSecondFactor } from "@/lib/login";
import { clientIp, limit } from "@/lib/ratelimit";
import { requestEmailChange } from "@/lib/account";
import { User } from "@/models";

const schema = z.object({ newEmail: z.string().trim().toLowerCase().email("Enter a valid email"), password: z.string().min(1).max(200), code: z.string().trim().max(20).optional() });
export const POST = handle(async (req) => {
  const me = await requireUser();
  const b = schema.parse(await req.json());
  await limit("email-change", [String(me._id), clientIp(req)], 5, 3600);
  await checkPassword(req, me.email, b.password); // must know the current password
  const full: any = await User.findById(me._id).select("twoFactor.enabled");
  if (full?.twoFactor?.enabled) { // and the authenticator code when two-step sign-in is on
    if (!b.code) throw new ApiError(401, "Enter the code from your authenticator app.");
    await requireSecondFactor(full, b.code);
  }
  await requestEmailChange(me, b.newEmail);
  return ok({ ok: true, message: "If that address can be used, we sent a confirmation link to it. It works for 60 minutes. Your email does not change until you open it." });
});
export const dynamic = "force-dynamic";