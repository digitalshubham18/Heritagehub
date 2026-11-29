import { z } from "zod";
import { NextResponse } from "next/server";
import { handle, ok } from "@/lib/api";
import { issueToken } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import { checkPassword, requireSecondFactor } from "@/lib/login";

/** Bearer-token sign-in for the mobile app. Same credentials, same rate limits and the same two-step check as the web login. */
export const POST = handle(async (req) => {
  const body = await req.json();
  const { email, password } = loginSchema.parse(body);
  const { code } = z.object({ code: z.string().trim().max(20).optional() }).parse(body);
  const user = await checkPassword(req, email, password);
  if (user.twoFactor?.enabled) {
    if (!code) return NextResponse.json({ error: "Enter the 6-digit code from your authenticator app.", twoFactorRequired: true }, { status: 401 });
    await requireSecondFactor(user, code);
  }
  return ok({ token: await issueToken(user), user: { id: user._id, name: user.name, email: user.email, role: user.role, assignedDestinations: user.assignedDestinations } });
});
export const dynamic = "force-dynamic";
