import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { isManagerRole, managerTwoFactorRequired } from "@/lib/twofactor";
import { User } from "@/models";

export const GET = handle(async () => {
  const me = await requireUser(undefined, { allowUnenrolled: true });
  const u: any = await User.findById(me._id).select("+twoFactor.recoveryHashes twoFactor.enabled twoFactor.enabledAt");
  return ok({ enabled: !!u.twoFactor?.enabled, enabledAt: u.twoFactor?.enabledAt, recoveryLeft: u.twoFactor?.recoveryHashes?.length || 0, required: managerTwoFactorRequired() && isManagerRole(me.role) });
});
export const dynamic = "force-dynamic";
