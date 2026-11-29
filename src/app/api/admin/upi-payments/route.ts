import { handle, ok } from "@/lib/api";
import { requireUser, scopeIds } from "@/lib/auth";
import { Booking, Destination, ParkingReservation, Payment, User } from "@/models";

/**
 * Online UPI QR payments waiting for a manager to check them against the bank app.
 *   GET /api/admin/upi-payments?status=pending|verified|rejected|all&q=<UTR, booking or parking reference>
 * Platform admins see every site; an operator sees only their own.
 */
export const GET = handle(async (req) => {
  const me = await requireUser(["admin", "operator"]);
  const sp = req.nextUrl.searchParams, status = sp.get("status") || "pending", q = (sp.get("q") || "").trim().toUpperCase();
  const f: any = { type: "charge", providerRef: /^UPI_/ };
  if (status === "pending") { f.status = { $in: ["created", "succeeded"] }; f.verification = { $exists: false }; } // "created" = visitor entered the UTR and is waiting for you to confirm it
  else if (status === "verified" || status === "rejected") f.verification = status;
  if (q) f.providerRef = new RegExp("^UPI_" + q.replace(/[^A-Z0-9]/g, ""));
  const rows: any[] = await Payment.find(f).sort({ createdAt: status === "pending" ? 1 : -1 }).limit(300).lean();
  const bIds = rows.map((p) => p.booking).filter(Boolean), rIds = rows.map((p) => p.parkingReservation).filter(Boolean);
  const [bs, rs]: any[] = await Promise.all([Booking.find({ _id: { $in: bIds } }).select("reference destination date quantity status checkedInAt user").lean(), ParkingReservation.find({ _id: { $in: rIds } }).select("reference destination date vehicleNumber status user").lean()]);
  const bMap = new Map(bs.map((b: any) => [String(b._id), b])), rMap = new Map(rs.map((r: any) => [String(r._id), r]));
  const dIds = [...new Set([...bs, ...rs].map((x: any) => String(x.destination)))];
  const [ds, us]: any[] = await Promise.all([Destination.find({ _id: { $in: dIds } }).select("name").lean(), User.find({ _id: { $in: rows.map((p) => p.user) } }).select("name email phone").lean()]);
  const dMap = new Map(ds.map((d: any) => [String(d._id), d.name])), uMap = new Map(us.map((u: any) => [String(u._id), u]));
  const scope = scopeIds(me);
  const items = rows.flatMap((p) => {
    const b: any = p.booking ? bMap.get(String(p.booking)) : null, r: any = p.parkingReservation ? rMap.get(String(p.parkingReservation)) : null, t = b || r;
    if (!t || (scope && !scope.includes(String(t.destination)))) return [];
    const u: any = uMap.get(String(p.user));
    return [{ id: p._id, utr: String(p.providerRef).slice(4), amountMinor: p.amountMinor, paidAt: p.createdAt, kind: b ? "ticket" : "parking", reference: t.reference, site: dMap.get(String(t.destination)) || "", date: t.date, detail: b ? `${b.quantity} ticket(s)` : `Vehicle ${r.vehicleNumber}`, targetStatus: t.status, used: !!b?.checkedInAt || r?.status === "arrived", visitor: u ? { name: u.name, email: u.email, phone: u.phone } : null, verification: p.verification || "pending", verifyNote: p.verifyNote }];
  });
  return ok({ items, pending: status === "pending" ? items.length : undefined });
});
export const dynamic = "force-dynamic";
