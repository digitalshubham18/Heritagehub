import { handle, ok } from "@/lib/api";
import { requireUser, scopeIds } from "@/lib/auth";
import { Donation } from "@/models";

export const GET = handle(async () => {
  const me = await requireUser(["admin", "operator"]);
  const sc = scopeIds(me), match: any = { status: "succeeded", ...(sc ? { destination: { $in: sc } } : {}) };
  const items: any[] = await Donation.find(match).sort({ createdAt: -1 }).limit(200).populate("destination", "name").lean();
  const byDest = new Map<string, { name: string; count: number; totalMinor: number }>();
  for (const d of items) { const k = String(d.destination?._id), r = byDest.get(k) || { name: d.destination?.name || "", count: 0, totalMinor: 0 }; r.count++; r.totalMinor += d.amountMinor; byDest.set(k, r); }
  return ok({ totalMinor: items.reduce((n, d) => n + d.amountMinor, 0), sites: [...byDest.values()].sort((a, b) => b.totalMinor - a.totalMinor), items: items.map((d) => ({ _id: d._id, at: d.createdAt, site: d.destination?.name, name: d.name, amountMinor: d.amountMinor, ref: d.providerRef })) });
});
export const dynamic = "force-dynamic";
