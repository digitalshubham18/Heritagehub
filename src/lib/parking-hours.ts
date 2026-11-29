import { ApiError } from "./api";
import { fmtTime, istParts, toMin } from "./utils";

/**
 * Parking can only be booked while the heritage site is open, and only for an arrival time inside its opening hours.
 *  - arrival must be at or after opening time and before closing time;
 *  - for today, arrival cannot be in the past and the site must not have closed already;
 *  - unless PARKING_BOOK_ONLY_WHEN_OPEN=false, the booking itself can only be made while the site is open (IST).
 * Pure (takes `now`), so it can be unit-tested.
 */
export function openWindow(dest: any) { return { open: toMin(dest.hours.open), close: toMin(dest.hours.close) }; }

export function assertParkingBookable(dest: any, date: string, arrival: string | undefined, now = istParts(), opts = { onlyWhenOpen: process.env.PARKING_BOOK_ONLY_WHEN_OPEN !== "false" }) {
  const { open, close } = openWindow(dest), hours = `${fmtTime(dest.hours.open)} to ${fmtTime(dest.hours.close)}`;
  if (opts.onlyWhenOpen && !(now.minutes >= open && now.minutes < close)) throw new ApiError(409, `${dest.name} is closed right now. Parking can be booked only during opening hours (${hours}).`);
  if (!/^\d{2}:\d{2}$/.test(arrival || "")) throw new ApiError(400, "Choose an arrival time");
  const a = toMin(arrival!);
  if (a < open || a >= close) throw new ApiError(409, `${dest.name} is open ${hours}. Choose an arrival time inside these hours.`);
  if (date === now.date) {
    if (now.minutes >= close) throw new ApiError(409, `${dest.name} has closed for today. Pick another date.`);
    if (a < now.minutes) throw new ApiError(409, "That arrival time has already passed. Pick a later time.");
  }
  return arrival!;
}
