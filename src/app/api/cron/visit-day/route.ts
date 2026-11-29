import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { runJob } from "@/lib/jobs";
import { sendVisitDayMessages } from "@/lib/visit-day";

/** Scheduled job (every 15 minutes). GET with  Authorization: Bearer $CRON_SECRET  from any free scheduler (cron-job.org, GitHub Actions, Vercel Cron). */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  return NextResponse.json(await runJob("visit-day", sendVisitDayMessages));
}
export const dynamic = "force-dynamic";
