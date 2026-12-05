import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { googleConfigured } from "@/lib/google";
import { User } from "@/models";

export const GET = handle(async () => {
  const me = await requireUser();
  const u: any = await User.findById(me._id).select("googleId").lean();
  return ok({ linked: !!u?.googleId, configured: googleConfigured(), allowed: me.role === "tourist" });
});
export const dynamic = "force-dynamic";