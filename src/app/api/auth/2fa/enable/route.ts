import { z } from "zod";
import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { limit } from "@/lib/ratelimit";
import { finishEnrollment } from "@/lib/twofactor";
import { audit } from "@/lib/audit";

/** Confirms the first code from the app, turns two-step sign-in on and returns the recovery codes (shown once). */
export const POST = handle(async (req) => {
  const me = await requireUser(undefined, { allowUnenrolled: true });
  await limit("2fa-enable", [String(me._id)], 10, 900);
  const { code } = z.object({ code: z.string().trim().min(6).max(8) }).parse(await req.json());
  const recoveryCodes = await finishEnrollment(me, code);
  if (me.role !== "tourist") await audit(me, "2fa.enable", "User", me._id, "Turned on two-step sign-in");
  return ok({ enabled: true, recoveryCodes });
});
export const dynamic = "force-dynamic";
