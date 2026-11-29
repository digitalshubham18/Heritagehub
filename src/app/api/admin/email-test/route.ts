import { z } from "zod";
import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { emailConfigured, sendEmailDetailed } from "@/lib/notify";

/** Admin only: sends a test email and says which provider worked or why each one failed, so a wrong key or an unverified sender is easy to spot. */
export const POST = handle(async (req) => {
  const me = await requireUser(["admin"]);
  const b = z.object({ to: z.string().email().optional() }).parse(await req.json().catch(() => ({})));
  const to = b.to || me.email;
  const r = await sendEmailDetailed({ to, subject: "HeritageHub test email", html: `<p>This is a test from HeritageHub. If you can read it, email delivery works.</p><p style="color:#777;font-size:12px">Sent ${new Date().toLocaleString("en-IN")}</p>` });
  return ok({ to, configured: emailConfigured(), ok: r.ok, provider: r.provider || null, tried: r.tried });
});
export const dynamic = "force-dynamic";
