/**
 * Break-glass: clears two-step sign-in for one account when no other admin can do it (the only admin lost their phone and recovery codes).
 *   npx tsx --env-file=.env.local scripts/reset-2fa.ts admin@example.com
 * The person signs in with their password, is sent to set up a new device, and every older session ends.
 */
import mongoose from "mongoose";
import { User } from "../src/models";

async function main() {
  const email = (process.argv[2] || "").toLowerCase().trim();
  if (!email) { console.error("Usage: reset-2fa.ts <email>"); process.exit(1); }
  await mongoose.connect(process.env.MONGODB_URI!);
  const r = await User.updateOne({ email }, { $set: { "twoFactor.enabled": false, "twoFactor.lastStep": 0 }, $unset: { "twoFactor.secretEnc": "", "twoFactor.pendingSecretEnc": "", "twoFactor.recoveryHashes": "", "twoFactor.enabledAt": "" }, $inc: { sessionVersion: 1 } });
  console.log(r.matchedCount ? `Two-step sign-in reset for ${email}.` : `No user with email ${email}.`);
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
