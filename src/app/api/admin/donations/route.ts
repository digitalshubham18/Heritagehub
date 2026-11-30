import { handle, ok } from "@/lib/api";
import { requireUser, scopeIds } from "@/lib/auth";
import { Donation } from "@/models";

export const GET = handle(async () => {
  const me = await requireUser(["admin", "operator"]);
  const sc = scopeIds(me), scope: any = sc ? { destination: { $in: sc } } : {};
  const [items, waiting]: any[] = await Promise.all([
    Donation.find({ status: "succeeded", ...scope }).sort({ createdAt: -1 }).limit(200).populate("destination", "name").lean(),
    // Donation.find({ status: "verifying", ...scope }).sort({ updatedAt: 1 }).limit(200).populate("destination", "name").lean(),
      Donation.find({ $or: [{ status: "verifying" }, { status: "created", provider: "upi", createdAt: { $gt: new Date(Date.now() - 48 * 3600 * 1000) } }], ...scope }).sort({ updatedAt: 1 }).limit(200).populate("destination", "name").lean(),
  ]);
  const byDest = new Map<string, { name: string; count: number; totalMinor: number }>();
  for (const d of items) { const k = String(d.destination?._id), r = byDest.get(k) || { name: d.destination?.name || "", count: 0, totalMinor: 0 }; r.count++; r.totalMinor += d.amountMinor; byDest.set(k, r); }
  return ok({
    totalMinor: items.reduce((n: number, d: any) => n + d.amountMinor, 0),
    sites: [...byDest.values()].sort((a, b) => b.totalMinor - a.totalMinor),
    items: items.map((d: any) => ({ _id: d._id, at: d.createdAt, site: d.destination?.name, name: d.name, email: d.email, amountMinor: d.amountMinor, ref: d.providerRef, utr: d.utr })),
    // pending: waiting.map((d: any) => ({ _id: d._id, at: d.updatedAt, site: d.destination?.name, name: d.name, email: d.email, amountMinor: d.amountMinor, utr: d.utr })),
    pending: waiting.map((d: any) => ({ _id: d._id, at: d.updatedAt, site: d.destination?.name, name: d.name, email: d.email, amountMinor: d.amountMinor, utr: d.utr, status: d.status })),  });
});
export const dynamic = "force-dynamic";