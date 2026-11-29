import { handle, ok } from "@/lib/api";
import { requireUser, scopeIds } from "@/lib/auth";
import { GuideRequest } from "@/models";

export const GET = handle(async () => {
  const me = await requireUser(["admin", "operator"]);
  const sc = scopeIds(me);
  const items: any[] = await GuideRequest.find(sc ? { destination: { $in: sc } } : {}).sort({ date: -1, createdAt: -1 }).limit(200).populate("guide", "name").populate("destination", "name").populate("user", "name phone").populate("booking", "reference quantity").lean();
  return ok({ items });
});
