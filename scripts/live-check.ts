/**
 * Live HTTP check of two-step sign-in, password change/reset, privacy requests, support report, reconciliation and e-invoice access.
 *   npm run seed
 *   REQUIRE_MANAGER_2FA=true npm run build && REQUIRE_MANAGER_2FA=true npm start      (in another terminal)
 *   BASE_URL=http://localhost:3000 CRON_SECRET=... npx tsx scripts/live-check.ts
 * Re-seed before re-running: it turns two-step sign-in on for the demo admin.
 */
import { totpAt } from "../src/lib/totp";

const B = process.env.BASE_URL || "http://localhost:3000";
let n = 0, bad = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) bad++; console.log(c ? "  ok  " : "  FAIL", m); };

class Sess {
  cookie = ""; ip = `10.1.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
  async req(path: string, body?: any, method?: string) {
    const r = await fetch(B + path, { method: method || (body !== undefined ? "POST" : "GET"), headers: { "Content-Type": "application/json", cookie: this.cookie, "x-forwarded-for": this.ip }, body: body !== undefined ? JSON.stringify(body) : undefined });
    for (const c of r.headers.getSetCookie?.() || []) { const [kv] = c.split(";"); this.cookie = kv.endsWith("=") ? "" : kv; }
    const text = await r.text(); let j: any = {}; try { j = JSON.parse(text); } catch { j = { raw: text }; }
    return { s: r.status, j, h: r.headers };
  }
}

(async () => {
  const a = new Sess();
  let r = await a.req("/api/auth/login", { email: "admin@heritagehub.test", password: "Admin@123" });
  ok(r.s === 200 && r.j.mustEnrollTwoFactor === true, "manager logs in but is told to set up two-step sign-in");
  r = await a.req("/api/admin/users"); ok(r.s === 403 && /two-step/i.test(r.j.error), "admin APIs are blocked until two-step is on (403)");
  r = await a.req("/api/auth/me"); ok(r.j.user?.mustEnrollTwoFactor === true, "/me reports mustEnrollTwoFactor");
  r = await a.req("/api/auth/2fa/setup", {}); const secret = r.j.secret; ok(r.s === 200 && /^[A-Z2-7]{32}$/.test(secret) && r.j.qr.startsWith("data:image/png"), "setup returns a secret and a QR image");
  r = await a.req("/api/auth/2fa/enable", { code: "000000" }); ok(r.s === 400, "a wrong code is refused");
  r = await a.req("/api/auth/2fa/enable", { code: totpAt(secret) }); const codes: string[] = r.j.recoveryCodes; ok(r.s === 200 && codes?.length === 10, "the right code turns it on and returns 10 recovery codes");
  r = await a.req("/api/admin/users"); ok(r.s === 200, "admin APIs work once enrolled");
  r = await a.req("/api/auth/2fa/disable", { password: "Admin@123", code: totpAt(secret) }); ok(r.s === 403, "a required manager can't turn it off (403)");

  const b = new Sess();
  r = await b.req("/api/auth/login", { email: "admin@heritagehub.test", password: "Admin@123" });
  ok(r.s === 200 && r.j.twoFactorRequired === true && !r.j.user && !!r.j.challenge, "login now returns only a challenge, no session");
  const chal = r.j.challenge; ok(b.cookie === "", "no session cookie was set by the password step");
  r = await b.req("/api/admin/users"); ok(r.s === 401, "without the second step the admin API says 401");
  const t = new Sess(); t.cookie = "hh_session=" + chal; r = await t.req("/api/auth/me"); ok(r.j.user === null, "the challenge token is not accepted as a session");
  r = await b.req("/api/auth/2fa/verify", { challenge: chal, code: "123456" }); ok(r.s === 401, "a wrong code at the second step is refused");
  const next = totpAt(secret, Date.now() + 30_000);
  r = await b.req("/api/auth/2fa/verify", { challenge: chal, code: next }); ok(r.s === 200 && r.j.user?.role === "admin", "the right code completes sign-in");
  r = await b.req("/api/admin/users"); ok(r.s === 200, "the new session works");
  const c = new Sess(); r = await c.req("/api/auth/login", { email: "admin@heritagehub.test", password: "Admin@123" });
  r = await c.req("/api/auth/2fa/verify", { challenge: r.j.challenge, code: next }); ok(r.s === 401, "the same code can't be used twice");
  r = await c.req("/api/auth/login", { email: "admin@heritagehub.test", password: "Admin@123" });
  r = await c.req("/api/auth/2fa/verify", { challenge: r.j.challenge, code: codes[0] }); ok(r.s === 200, "a recovery code signs in");
  r = await c.req("/api/auth/login", { email: "admin@heritagehub.test", password: "Admin@123" });
  r = await c.req("/api/auth/2fa/verify", { challenge: r.j.challenge, code: codes[0] }); ok(r.s === 401, "...but only once");

  const m = new Sess(); r = await m.req("/api/auth/token", { email: "admin@heritagehub.test", password: "Admin@123" }); ok(r.s === 401 && r.j.twoFactorRequired === true, "mobile token needs the code too");
  r = await m.req("/api/auth/token", { email: "admin@heritagehub.test", password: "Admin@123", code: codes[1] }); ok(r.s === 200 && !!r.j.token, "mobile token works with a code");

  // c holds a session from the recovery-code sign-in above; changing the password in b must end it
  const old = new Sess(); old.cookie = c.cookie; r = await old.req("/api/auth/me"); ok(!!r.j.user, "the other browser is signed in before the change");
  r = await b.req("/api/profile", { currentPassword: "Admin@123", newPassword: "Admin@1234" }, "PATCH"); ok(r.s === 200 && r.j.signedOutElsewhere, "password change succeeds");
  r = await b.req("/api/auth/me"); ok(!!r.j.user, "this browser stays signed in (fresh session)");
  r = await old.req("/api/auth/me"); ok(r.j.user === null, "the other browser's session is ended");
  r = await b.req("/api/profile", { currentPassword: "Admin@1234", newPassword: "Admin@123" }, "PATCH"); ok(r.s === 200, "password restored");

  const f = new Sess(); const r1 = await f.req("/api/auth/forgot", { email: "admin@heritagehub.test" }); const r2 = await f.req("/api/auth/forgot", { email: "nobody@x.test" });
  ok(r1.s === 200 && r2.s === 200 && r1.j.message === r2.j.message, "forgot-password answers identically for known and unknown emails");
  r = await f.req("/api/auth/reset", { token: "x".repeat(43), password: "Whatever123" }); ok(r.s === 400, "a made-up reset token is refused");

  const t1 = new Sess(); await t1.req("/api/auth/login", { email: "tourist@heritagehub.test", password: "Tourist@123" });
  r = await t1.req("/api/me/data"); ok(r.s === 200 && !!r.h.get("content-disposition")?.includes("attachment") && r.j.profile?.email === "tourist@heritagehub.test" && !JSON.stringify(r.j).includes("passwordHash"), "visitor downloads their data (attachment, no secrets)");
  r = await t1.req("/api/me/data?preview=1"); const blockers = r.j.blockers; ok(Array.isArray(blockers), `erase preview lists what blocks it (${blockers?.length})`);
  r = await t1.req("/api/me/erase", { password: "Tourist@123", confirm: "ERASE" }); ok(blockers.length ? r.s === 409 : r.s === 200, blockers.length ? "erase is refused while there are upcoming items" : "erase completed");
  r = await t1.req("/api/me/erase", { password: "wrong", confirm: "ERASE" }); ok(r.s === 400 || r.s === 409, "erase needs the right password");

  const s0 = new Sess(); await s0.req("/api/auth/login", { email: "staff@heritagehub.test", password: "Staff@123" });
  r = await s0.req("/api/admin/support-sla"); ok(r.s === 403, "staff can't open the support report");
  r = await b.req("/api/admin/support-sla"); ok(r.s === 200 && typeof r.j.summary.waiting === "number", `support report answers (waiting ${r.j.summary?.waiting})`);
  r = await b.req("/api/support"); ok(r.s === 200 && r.j.items.every((i: any) => i.sla), "support list items carry SLA state");
  r = await b.req("/api/admin/reconcile", { csv: "Date,Narration,Deposit Amt\n01/11/26,UPI-X,100.00\n", from: "2026-10-25", to: "2026-11-01" }); ok(r.s === 201 && r.j.totals.bankCredits >= 0, "reconciliation runs on an uploaded CSV");
  r = await b.req("/api/admin/reconcile", { csv: "nonsense without headers here\n1,2,3\n", from: "2026-10-25", to: "2026-11-01" }); ok(r.s === 400 && /column headings/.test(r.j.error), "a bad statement gets a clear message");
  r = await s0.req("/api/admin/reconcile"); ok(r.s === 403, "staff can't reconcile");
  r = await b.req("/api/admin/einvoice"); ok(r.s === 200 && Array.isArray(r.j.rows) && Array.isArray(r.j.sellerSetup), "e-invoice page data answers (admin)");
  const op = new Sess(); await op.req("/api/auth/login", { email: "operator1@heritagehub.test", password: "Operator@123" });
  r = await op.req("/api/admin/einvoice"); ok(r.s === 401 || r.s === 403, "operators can't use e-invoice (blocked)");
  const cs = process.env.CRON_SECRET || "cron-secret";
  let x = await fetch(B + "/api/cron/support-sla", { headers: { authorization: `Bearer ${cs}` } }); ok(x.status === 200, "support digest cron answers with the secret");
  x = await fetch(B + "/api/cron/support-sla"); ok(x.status === 401, "...and refuses without it");
  console.log(`\n${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
