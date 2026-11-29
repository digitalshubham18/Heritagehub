import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { runJob } from "@/lib/jobs";
import { releaseNoShows } from "@/lib/no-shows";
import { handleLateArrivals } from "@/lib/late-arrivals";
import { sendVisitRatingPrompts } from "@/lib/visit-rating";

/** Scheduled job (every 15 minutes): no-show seat release, late/missed-visitor messages, post-visit rating requests. GET with  Authorization: Bearer $CRON_SECRET  from any free scheduler (cron-job.org, GitHub Actions, Vercel Cron). */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  // One 15-minute schedule runs all three, so nothing new has to be set up: give back unused seats, tell late / missing visitors, ask arrived visitors for a rating.
  const noShows = await runJob("no-shows", releaseNoShows);
  const late = await runJob("late-arrivals", handleLateArrivals).catch((e) => ({ error: String(e?.message || e) }));
  const ratings = await runJob("visit-ratings", sendVisitRatingPrompts).catch((e) => ({ error: String(e?.message || e) }));
  return NextResponse.json({ ...noShows, late, ratings });
}
export const dynamic = "force-dynamic";
