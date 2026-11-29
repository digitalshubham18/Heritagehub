import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { readFileSync } from "fs";
import { parseCode, ticketCode } from "../src/lib/booking";
import { codeFromScan } from "../src/lib/scan-code";
import { appUrl, isLocalAddress } from "../src/lib/app-url";
import { jpegInfo, publicTicketUrl, ticketQrValue } from "../src/lib/ticket-files";
import { buildTicketPdf } from "../src/lib/ticket-pdf";
import { guidelinesFor } from "../src/lib/guidelines";
import { guidelinesWhatsAppLink } from "../src/lib/notify";
import { visitDayText } from "../src/lib/visit-day";

const JPG = Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAwAEADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCeiiivnT6QKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigD/2Q==", "base64");
const qr = { size: 21, dark: (r: number, c: number) => (r * 7 + c * 3) % 5 < 2 };
const pdfData = { name: "Taj Mahal", place: "Agra, Uttar Pradesh", type: "monument", unesco: true, reference: "HH-AB12-CD34", dateText: "Sat, 28 Nov 2026", slotText: "10:00 AM to 11:00 AM", startText: "10:00 AM", visitors: 2, visitorsText: "2 visitors", windowText: "Entry allowed 9:45 AM to 11:30 AM", items: "2 x Adult", totalText: "80", guidelines: ["Carry ID"], early: 15, late: 30 };

describe("ticket QR holds a web link that phones can open", () => {
  const env = { ...process.env };
  beforeEach(() => { process.env.APP_URL = "https://heritage.example.com/"; });
  afterEach(() => { process.env = { ...env }; });
  it("QR value is the public ticket address", () => {
    expect(ticketQrValue("HH-ABCD-2345")).toBe(publicTicketUrl("HH-ABCD-2345"));
    expect(ticketQrValue("HH-ABCD-2345")).toBe(`https://heritage.example.com/ticket/${encodeURIComponent(ticketCode("HH-ABCD-2345"))}`);
  });
  it("the gate scanner reads the signed code back out of the address", () => {
    const url = ticketQrValue("HH-ABCD-2345");
    expect(codeFromScan(url)).toBe(ticketCode("HH-ABCD-2345"));
    expect(parseCode(url)).toEqual({ ref: "HH-ABCD-2345", signed: true });
    expect(parseCode(ticketCode("HH-ABCD-2345"))).toEqual({ ref: "HH-ABCD-2345", signed: true }); // old printed QRs still work
  });
  it("rejects a tampered address", () => {
    const url = ticketQrValue("HH-ABCD-2345");
    expect(parseCode(url.replace("2345", "2346"))).toBeNull();
    expect(parseCode("https://evil.example/other/path")).toBeNull();
  });
});

describe("site address", () => {
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; });
  it("uses APP_URL when it is public, adds https and strips the slash", () => { process.env.APP_URL = "heritage.example.com/"; expect(appUrl()).toBe("https://heritage.example.com"); });
  it("falls back to the Vercel address when APP_URL is local", () => { process.env.APP_URL = "http://localhost:3000"; process.env.VERCEL_PROJECT_PRODUCTION_URL = "hh.vercel.app"; expect(appUrl()).toBe("https://hh.vercel.app"); });
  it("flags addresses a phone cannot open", () => { for (const u of ["http://localhost:3000", "http://127.0.0.1:3000", "http://192.168.1.5:3000"]) expect(isLocalAddress(u)).toBe(true); expect(isLocalAddress("https://heritage.example.com")).toBe(false); });
});

describe("real photo on the PDF ticket", () => {
  it("reads a JPEG and refuses other data", () => {
    expect(jpegInfo(JPG)).toMatchObject({ width: 64, height: 48, components: 3 });
    expect(jpegInfo(Buffer.from("not a jpeg"))).toBeNull();
  });
  it("embeds the photo as an image XObject and draws it", () => {
    const text = buildTicketPdf({ ...pdfData, photo: jpegInfo(JPG)! }, qr).toString("latin1");
    expect(text).toContain("/Subtype /Image"); expect(text).toContain("/DCTDecode"); expect(text).toContain("/Im1 Do"); expect(text).toContain("/XObject << /Im1 8 0 R >>");
  });
  it("still builds, with the drawn illustration, when no photo could be loaded", () => {
    const text = buildTicketPdf(pdfData, qr).toString("latin1");
    expect(text).not.toContain("/Subtype /Image"); expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
  });
});

describe("guidelines", () => {
  it("gives every site a full, de-duplicated list", () => {
    const g = guidelinesFor({ slug: "x", type: "fort", guidelines: ["Carry a valid photo ID that matches your booking", "Free water at the Diwan-i-Aam"] });
    expect(g.length).toBeGreaterThanOrEqual(9); expect(new Set(g).size).toBe(g.length);
    expect(g.join(" ")).toMatch(/photo ID/); expect(g).toContain("Free water at the Diwan-i-Aam"); // the manager's own line stays
    expect(g.filter((x) => /Carry a valid photo ID that matches/.test(x))).toHaveLength(0); // the old generic seed line is not repeated
  });
  it("adds site-specific rules", () => { expect(guidelinesFor({ slug: "taj-mahal", type: "monument" }).join(" ")).toMatch(/mausoleum/); expect(guidelinesFor({ slug: "x", type: "museum" }).join(" ")).toMatch(/cloakroom/i); });
});

describe("WhatsApp guidelines link", () => {
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; });
  const text = visitDayText({ who: "Asha", name: "Taj Mahal", date: "2026-11-29", when: "10:00 AM to 11:00 AM", win: "Entry allowed 9:45 AM to 11:30 AM", ref: "HH-AB12-CD34", qty: 2, guides: guidelinesFor({ slug: "taj-mahal", type: "monument" }), ticket: "https://x.test/ticket/abc" });
  it("works with no WhatsApp business setup: opens the visitor's own chat with the full guide typed in", () => {
    delete process.env.WHATSAPP_BUSINESS_NUMBER;
    const u = guidelinesWhatsAppLink("HH-AB12-CD34", text, "98765 43210");
    expect(u.startsWith("https://wa.me/919876543210?text=")).toBe(true);
    expect(decodeURIComponent(u.split("text=")[1])).toContain("Please remember");
    expect(u.length).toBeLessThan(2100);
  });
  it("opens WhatsApp's contact picker when the phone is unknown (public ticket page never carries a phone)", () => { delete process.env.WHATSAPP_BUSINESS_NUMBER; expect(guidelinesWhatsAppLink("HH-AB12-CD34", text).startsWith("https://wa.me/?text=")).toBe(true); });
  it("the message has the slot, entry window, ticket link and numbered guidelines", () => { for (const s of ["Taj Mahal", "10:00 AM to 11:00 AM", "Entry allowed", "HH-AB12-CD34", "https://x.test/ticket/abc", "1. "]) expect(text).toContain(s); });
});
