import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { sendClosingAlerts } from "@/lib/closing-alerts";

/**
 * Scheduler trigger: tells visitors whose parking is booked today that the site closes within the hour.
 *   GET /api/cron/closing-alerts   with   Authorization: Bearer $CRON_SECRET   (every 10 to 15 minutes)
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  return NextResponse.json(await sendClosingAlerts());
}
export const dynamic = "force-dynamic";
