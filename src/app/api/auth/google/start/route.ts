import { NextRequest, NextResponse } from "next/server";
import { signPurpose } from "@/lib/auth";
import { appUrl } from "@/lib/app-url";
import { authUrl, googleConfigured, newPkce, rand, safeNext } from "@/lib/google";

export async function GET(req: NextRequest) {
  if (!googleConfigured()) return NextResponse.redirect(`${appUrl()}/login?google_error=off`);
  const sp = req.nextUrl.searchParams;
  const mode = sp.get("mode") === "link" ? "link" : "signin", next = safeNext(sp.get("next"));
  const { verifier, challenge } = newPkce(), state = rand(), nonce = rand();
  const saved = await signPurpose("goauth", "google", "10m", { state, nonce, verifier, mode, next });
  const res = NextResponse.redirect(authUrl(state, nonce, challenge));
  res.cookies.set("hh_goauth", saved, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/auth/google", maxAge: 600 });
  return res;
}
export const dynamic = "force-dynamic";