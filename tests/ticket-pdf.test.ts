import { describe, expect, it } from "vitest";
import { buildTicketPdf } from "../src/lib/ticket-pdf";

const qr = { size: 21, dark: (r: number, c: number) => (r * 7 + c * 3) % 5 < 2 };
const data = { name: "Taj Mahal", place: "Agra, Uttar Pradesh", type: "monument", unesco: true, reference: "HH-AB12-CD34", dateText: "Sat, 28 Nov 2026", slotText: "10:00 AM to 11:00 AM", startText: "10:00 AM", visitors: 2, visitorsText: "2 visitors", windowText: "Entry allowed 9:45 AM to 11:30 AM", items: "2 x Adult", totalText: "\u20B980.00", guidelines: ["Carry a valid photo ID (it's required)", "Keep (bags) small \\ light"], link: "https://example.com/ticket/x", early: 15, late: 30 };

describe("ticket PDF", () => {
  it("is a well-formed PDF with the ticket and the guidelines", () => {
    const pdf = buildTicketPdf(data, qr), text = pdf.toString("latin1");
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(text).toContain("HH-AB12-CD34");
    expect(text).toContain("Rs 80.00"); // the rupee sign is not in the standard fonts
    expect(text).toContain("\\(bags\\)"); // brackets and backslashes are escaped inside PDF strings
    expect((text.match(/\/Type \/Page /g) || []).length).toBeGreaterThanOrEqual(2);
  });
  it("lists the right byte offsets in the cross-reference table", () => {
    const pdf = buildTicketPdf(data, qr), text = pdf.toString("latin1"), start = Number(/startxref\n(\d+)/.exec(text)![1]);
    expect(text.slice(start, start + 4)).toBe("xref");
    const first = /0000000009 00000 n|(\d{10}) 00000 n/.exec(text.slice(start))!;
    expect(text.slice(Number(first[1]), Number(first[1]) + 7)).toBe("1 0 obj");
  });
});
