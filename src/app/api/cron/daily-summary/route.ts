import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { runJob } from "@/lib/jobs";
import { sendDailySummary } from "@/lib/daily-summary";

/** Scheduled job (once a day, evening, for example 9 pm IST). GET with  Authorization: Bearer $CRON_SECRET  from any free scheduler (cron-job.org, GitHub Actions, Vercel Cron). */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  return NextResponse.json(await runJob("daily-summary", sendDailySummary));
}
export const dynamic = "force-dynamic";
