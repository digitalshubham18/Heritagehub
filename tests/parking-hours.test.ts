import { describe, expect, it } from "vitest";
import { assertParkingBookable } from "@/lib/parking-hours";
import { photoUrl } from "@/lib/images";
import { upiUri } from "@/lib/collect";

const dest = { name: "Taj Mahal", hours: { open: "06:00", close: "18:00" } };
const T = "2026-11-24";
const on = { onlyWhenOpen: true }, off = { onlyWhenOpen: false };

describe("parking only while the site is open", () => {
  it("allows a booking during opening hours for a time inside them", () => expect(assertParkingBookable(dest, T, "10:00", { date: T, minutes: 9 * 60 }, on)).toBe("10:00"));
  it("blocks booking while the site is closed (night)", () => expect(() => assertParkingBookable(dest, T, "10:00", { date: T, minutes: 2 * 60 }, on)).toThrow(/closed right now/));
  it("blocks booking after closing time", () => expect(() => assertParkingBookable(dest, T, "10:00", { date: T, minutes: 18 * 60 }, on)).toThrow(/closed right now/));
  it("rejects an arrival before opening", () => expect(() => assertParkingBookable(dest, "2026-11-25", "05:30", { date: T, minutes: 9 * 60 }, on)).toThrow(/open 6:00 AM to 6:00 PM/));
  it("rejects an arrival at or after closing", () => expect(() => assertParkingBookable(dest, "2026-11-25", "18:00", { date: T, minutes: 9 * 60 }, on)).toThrow(/Choose an arrival time inside/));
  it("rejects a time already past today", () => expect(() => assertParkingBookable(dest, T, "08:00", { date: T, minutes: 9 * 60 }, on)).toThrow(/already passed/));
  it("with onlyWhenOpen off, advance booking at night works for an in-hours arrival", () => expect(assertParkingBookable(dest, "2026-11-25", "09:00", { date: T, minutes: 2 * 60 }, off)).toBe("09:00"));
  it("requires an arrival time", () => expect(() => assertParkingBookable(dest, T, undefined, { date: T, minutes: 9 * 60 }, on)).toThrow(/arrival/));
});
describe("photo urls and exact-amount UPI", () => {
  it("turns a slow Special:FilePath redirect into a direct CDN thumbnail", () => expect(photoUrl("https://commons.wikimedia.org/wiki/Special:FilePath/Taj_Mahal_in_March_2004.jpg?width=1400", 640)).toBe("https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Taj_Mahal_in_March_2004.jpg/640px-Taj_Mahal_in_March_2004.jpg"));
  it("leaves other hosts alone", () => expect(photoUrl("https://example.com/a.jpg", 640)).toBe("https://example.com/a.jpg"));
  it("UPI link carries the exact amount to two decimals", () => { const u = upiUri({ vpa: "me@okbank", name: "Me", amountMinor: 123450 }); expect(u).toContain("pa=me%40okbank"); expect(u).toContain("am=1234.50"); expect(u).toContain("cu=INR"); });
});

import { minutesToClose } from "@/lib/closing-alerts";
describe("closing-time alerts", () => {
  const h = { open: "06:00", close: "18:00" };
  it("alerts within the last hour", () => expect(minutesToClose(h, 17 * 60 + 10)).toBe(50));
  it("not earlier in the day", () => expect(minutesToClose(h, 12 * 60)).toBeNull());
  it("not after closing", () => expect(minutesToClose(h, 18 * 60 + 5)).toBeNull());
  it("not before opening", () => expect(minutesToClose(h, 5 * 60)).toBeNull());
});
