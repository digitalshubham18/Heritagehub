import { JobRun } from "@/models";

/** The scheduled jobs and how often each should run (used by the status page to say "late"). */
export const JOBS = [
  { name: "slot-reminders", label: "Reminder before the slot (email, SMS, WhatsApp link)", everyMin: 15 },
  { name: "no-shows", label: "Give back seats nobody used", everyMin: 15 },
  { name: "late-arrivals", label: "Message visitors who have not arrived (runs with no-shows)", everyMin: 15 },
  { name: "visit-ratings", label: "Rating link after the visit (runs with no-shows)", everyMin: 15 },
  { name: "visit-day", label: "WhatsApp message on the visit day (needs a paid template)", everyMin: 15, optional: true },
  { name: "review-requests", label: "Ask visitors for a review", everyMin: 1440 },
  { name: "daily-summary", label: "Evening summary email to admins", everyMin: 1440 },
];

/** Runs a scheduled job and records the result so Admin > System status can show when it last ran and whether it worked. */
export async function runJob<T>(name: string, fn: () => Promise<T>): Promise<T> {
  const t0 = Date.now();
  try {
    const r = await fn();
    await JobRun.create({ job: name, ok: true, ms: Date.now() - t0, summary: JSON.stringify(r).slice(0, 300) }).catch(() => undefined);
    return r;
  } catch (e) {
    await JobRun.create({ job: name, ok: false, ms: Date.now() - t0, error: String((e as Error).message).slice(0, 300) }).catch(() => undefined);
    throw e;
  }
}
