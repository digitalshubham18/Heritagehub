/** Prints guest contact messages saved before they became support tickets.
 *   npx tsx --env-file=.env.local scripts/old-contact-messages.ts */
import mongoose from "mongoose";
import { Notification } from "../src/models";

async function main() {
  await mongoose.connect(process.env.MONGODB_URI!);
  const rows: any[] = await Notification.find({ type: "contact" }).sort({ createdAt: 1 }).lean();
  console.log(rows.length ? rows.map((r) => `${new Date(r.createdAt).toLocaleString("en-IN")}  ${r.message}`).join("\n\n") : "No old contact messages.");
  await mongoose.disconnect();
}
main();