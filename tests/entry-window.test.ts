import { describe, expect, it } from "vitest";
import { entryWindow, entryWindowText } from "../src/lib/entry-window";

describe("entry window", () => {
  it("opens 15 minutes before the slot and closes 30 minutes after it ends", () => {
    expect(entryWindow("10:00", "11:00")).toEqual({ from: 9 * 60 + 45, to: 11 * 60 + 30 });
    expect(entryWindowText("10:00", "11:00")).toBe("Entry allowed 9:45 AM to 11:30 AM");
  });
  it("never goes outside the day", () => {
    expect(entryWindow("00:05", "23:50")).toEqual({ from: 0, to: 23 * 60 + 59 });
  });
});
