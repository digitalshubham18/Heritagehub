import { z } from "zod";
import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { checkPassword } from "@/lib/login";
import { limit } from "@/lib/ratelimit";
import { createErasureRequest, myErasureRequest, withdrawErasureRequest } from "@/lib/erasure-requests";

export const GET = handle(async () => ok({ request: await myErasureRequest(await requireUser()) }));

export const POST = handle(async (req) => {
  const me = await requireUser();
  const b = z.object({ password: z.string().min(1).max(200), reason: z.string().trim().max(500).optional() }).parse(await req.json());
  await limit("erase-request", [String(me._id)], 3, 3600);
  await checkPassword(req, me.email, b.password); // a stolen open session can't ask for erasure
  await createErasureRequest(me, b.reason);
  return ok({ ok: true }, 201);
});

export const DELETE = handle(async () => { await withdrawErasureRequest(await requireUser()); return ok({ withdrawn: true }); });
export const dynamic = "force-dynamic";