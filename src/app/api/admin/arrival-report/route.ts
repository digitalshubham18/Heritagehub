import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { AuditLog } from "@/models";

const ACTIONS = ["entry.override", "entry.slot_move", "booking.slot_change"];
const FLAG_AT = 5; // a person with this many gate overrides in the period is highlighted for review

/** Who let visitors in outside their slot, who moved slots at the gate, and visitors' own slot changes, for the last N days. */
export const GET = handle(async (req) => {
  const me = await requireUser(["admin", "operator"]);
  const days = Math.min(180, Math.max(1, Number(req.nextUrl.searchParams.get("days")) || 30));
  const f: any = { action: { $in: ACTIONS }, createdAt: { $gte: new Date(Date.now() - days * 864e5) } };
  if (me.role === "operator") f.operator = me.operator;
  const items: any[] = await AuditLog.find(f).sort({ createdAt: -1 }).limit(1000).lean();
  const by = new Map<string, { name: string; allowed: number; moved: number }>();
  for (const a of items) {
    if (a.action === "booking.slot_change") continue; // a visitor's own move is not a staff action
    const k = String(a.actor), r = by.get(k) || { name: a.actorName || "Unknown", allowed: 0, moved: 0 };
    if (a.action === "entry.override") r.allowed++; else r.moved++;
    by.set(k, r);
  }
  const staff = [...by.entries()].map(([id, r]) => ({ id, ...r, flagged: r.allowed >= FLAG_AT })).sort((a, b) => b.allowed - a.allowed || b.moved - a.moved);
  const count = (a: string) => items.filter((x) => x.action === a).length;
  return ok({ days, flagAt: FLAG_AT, totals: { allowedIn: count("entry.override"), gateMoves: count("entry.slot_move"), visitorMoves: count("booking.slot_change") }, staff, items: items.slice(0, 200) });
});
export const dynamic = "force-dynamic";
