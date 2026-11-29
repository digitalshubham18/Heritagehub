import { fmtTime, toHHMM, toMin } from "./utils";

/** Arrival rules, in minutes. Early arrivals are the crowd risk (they take a seat in a slot that may be full); late ones are harmless because their seat was already held. */
export const earlyMin = () => Number(process.env.ENTRY_EARLY_MINUTES ?? 15);
export const earlyMaxMin = () => Number(process.env.ENTRY_EARLY_MAX_MINUTES ?? 60);
export const lateMin = () => Number(process.env.ENTRY_SLOT_GRACE_MINUTES ?? 30);

/** The window (minutes after midnight) in which a ticket for this slot is always accepted. */
export function entryWindow(start: string, end: string) {
  return { from: Math.max(0, toMin(start) - earlyMin()), to: Math.min(24 * 60 - 1, toMin(end) + lateMin()) };
}
/** For example "Entry allowed 9:45 AM to 11:30 AM". Shown on the ticket and in reminders. */
export function entryWindowText(start: string, end: string) {
  const w = entryWindow(start, end);
  return `Entry allowed ${fmtTime(toHHMM(w.from))} to ${fmtTime(toHHMM(w.to))}`;
}
