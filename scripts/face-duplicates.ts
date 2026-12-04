/** Lists pairs of accounts whose enrolled faces look like the same person.
 *   npx tsx --env-file=.env.local scripts/face-duplicates.ts */
import mongoose from "mongoose";
import { User } from "../src/models";
import { decryptSecret } from "../src/lib/twofactor";
import { dist, FACE_DUPLICATE_DISTANCE } from "../src/lib/face";

async function main() {
  await mongoose.connect(process.env.MONGODB_URI!);
  const users: any[] = await User.find({ "face.enabled": true }).select("email +face.templatesEnc").lean();
  const faces = users.map((u) => ({ email: u.email, s: JSON.parse(decryptSecret(u.face.templatesEnc)) as number[][] }));
  let found = 0;
  for (let i = 0; i < faces.length; i++) for (let j = i + 1; j < faces.length; j++) {
    const d = Math.min(...faces[i].s.flatMap((a) => faces[j].s.map((b) => dist(a, b))));
    if (d < FACE_DUPLICATE_DISTANCE) { found++; console.log(`Possible duplicate: ${faces[i].email} and ${faces[j].email} (distance ${d.toFixed(2)})`); }
  }
  console.log(found ? `${found} possible duplicate pair(s).` : `No duplicates among ${faces.length} enrolled face(s).`);
  await mongoose.disconnect();
}
main();