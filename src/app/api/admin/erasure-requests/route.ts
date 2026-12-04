import { z } from "zod";
import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { ErasureRequest } from "@/models";
import { linkedRecords } from "@/lib/privacy";
import { decideErasure } from "@/lib/erasure-requests";

/** Platform admins only: erasing a visitor is permanent. */
export const GET = handle(async (req) => {
  await requireUser(["admin"]);
  // Light mode for the overview banner: just the number waiting
  if (req.nextUrl.searchParams.get("count") === "1") return ok({ pending: await ErasureRequest.countDocuments({ status: "pending" }) });
  const rows: any[] = await ErasureRequest.find({}).sort({ createdAt: -1 }).limit(100).lean();
  const items = [];
  for (const r of rows) {
    const blockers = r.status === "pending" ? (await linkedRecords(r.user)).blockers : [];
    items.push({ _id: r._id, status: r.status, name: r.name, email: r.email, reason: r.reason, createdAt: r.createdAt, decidedAt: r.decidedAt, decidedByName: r.decidedByName, adminNote: r.adminNote, userRef: r.userRef, blockers });
  }
  return ok({ items });
});

export const PATCH = handle(async (req) => {
  const me = await requireUser(["admin"]);
  const b = z.object({ id: z.string().min(1), action: z.enum(["approve", "reject"]), note: z.string().trim().max(500).optional() }).parse(await req.json());
  return ok(await decideErasure(me, b.id, b.action, b.note));
});
export const dynamic = "force-dynamic";