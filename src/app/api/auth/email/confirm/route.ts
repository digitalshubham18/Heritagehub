import { z } from "zod";
import { handle, ok } from "@/lib/api";
import { createSession, requireUser } from "@/lib/auth";
import { limit } from "@/lib/ratelimit";
import { completeEmailChange } from "@/lib/account";

export const POST = handle(async (req) => {
  const me = await requireUser();
  const { token } = z.object({ token: z.string().min(20).max(200) }).parse(await req.json());
  await limit("email-confirm", [String(me._id)], 10, 3600);
  const u = await completeEmailChange(me, token);
  const s = await createSession(u); // this device gets a fresh session; all older ones are ended
  return ok({ ...s, email: u.email });
});
export const dynamic = "force-dynamic";