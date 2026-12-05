import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { readPurpose, requireUser, signPurpose } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { appUrl } from "@/lib/app-url";import { googleProfile } from "@/lib/google";
import { clientIp, limit } from "@/lib/ratelimit";
import { User } from "@/models";

export async function GET(req: NextRequest) {
  const base = appUrl(), sp = req.nextUrl.searchParams;
  const clear = (r: NextResponse) => { r.cookies.set("hh_goauth", "", { path: "/api/auth/google", maxAge: 0 }); return r; };
  const fail = (code: string, to = "/login") => clear(NextResponse.redirect(`${base}${to}?google_error=${code}`));
  try {
    await connectDB();
    await limit("google-callback", [clientIp(req)], 30, 600);
    const saved = await readPurpose(req.cookies.get("hh_goauth")?.value || "", "goauth");
    const code = sp.get("code");
    if (!saved || !code || sp.get("state") !== saved.state) return fail("state");
    const p = await googleProfile(code, saved.verifier, saved.nonce);
    if (!p) return fail("verify");

    if (saved.mode === "link") { // a signed-in user connecting Google to their own account
      const me = await requireUser();
      if (await User.exists({ googleId: p.sub, _id: { $ne: me._id } })) return fail("taken", "/account/security");
      await User.updateOne({ _id: me._id }, { $set: { googleId: p.sub } });
      return clear(NextResponse.redirect(`${base}/account/security?google=linked`));
    }

    let user: any = await User.findOne({ googleId: p.sub });
    if (!user) {
      // Never attach Google to an existing password account automatically: someone could have registered that email before its owner.
      if (await User.exists({ email: p.email })) return fail("exists");
      user = await User.create({ name: p.name, email: p.email, googleId: p.sub, role: "tourist", passwordHash: await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10) });
    }
    if (!user.active || user.role !== "tourist") return fail("blocked");
    const ticket = await signPurpose("google", String(user._id), "2m"); // one-time hand-over, put in the URL fragment so servers never log it
    return clear(NextResponse.redirect(`${base}/login${saved.next ? `?next=${encodeURIComponent(saved.next)}` : ""}#google=${ticket}`));
  } catch { return fail("error"); }
}
export const dynamic = "force-dynamic";