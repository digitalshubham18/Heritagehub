import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { limit } from "@/lib/ratelimit";
import { beginEnrollment } from "@/lib/twofactor";

export const POST = handle(async () => {
  const me = await requireUser(undefined, { allowUnenrolled: true });
  await limit("2fa-setup", [String(me._id)], 10, 3600);
  return ok(await beginEnrollment(me));
});
export const dynamic = "force-dynamic";
