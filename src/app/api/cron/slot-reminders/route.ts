import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { runJob } from "@/lib/jobs";
import { sendSlotReminders } from "@/lib/slot-reminders";

/**
 * Trigger every 15 minutes (any free scheduler: cron-job.org, GitHub Actions, Vercel Cron):
 *   GET /api/cron/slot-reminders   with   Authorization: Bearer $CRON_SECRET
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  return NextResponse.json(await runJob("slot-reminders", sendSlotReminders));
}
export const dynamic = "force-dynamic";
