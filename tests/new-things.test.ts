import { describe, expect, it, vi } from "vitest";

vi.mock("@/data/local-photos.json", () => ({ default: { "Taj_Mahal_in_March_2004.jpg": [320, 640, 1280], "Only_Small.jpg": [320] } }));
import { localName, photoSrcSet, photoUrl } from "@/lib/images";
import { sketchfabIdFrom } from "@/lib/models3d";

describe("self-hosted photos", () => {
  const taj = "https://commons.wikimedia.org/wiki/Special:FilePath/Taj_Mahal_in_March_2004.jpg?width=1400";
  it("uses our own copy when it was downloaded", () => expect(photoUrl(taj, 640)).toBe(localName("Taj_Mahal_in_March_2004.jpg", 640)));
  it("picks the next size up", () => expect(photoUrl(taj, 700)).toBe(localName("Taj_Mahal_in_March_2004.jpg", 1280)));
  it("falls back to the largest copy it has", () => expect(photoUrl("https://commons.wikimedia.org/wiki/Special:FilePath/Only_Small.jpg", 1280)).toBe(localName("Only_Small.jpg", 320)));
  it("keeps using Wikimedia for photos not downloaded", () => expect(photoUrl("https://commons.wikimedia.org/wiki/Special:FilePath/Not_Local.jpg", 640)).toContain("upload.wikimedia.org"));
  it("builds a srcset from the local sizes only", () => expect(photoSrcSet(taj)?.split(", ").length).toBe(3));
  it("local paths point to /site-photos", () => expect(localName("a b.jpg", 320)).toMatch(/^\/site-photos\/[0-9a-f]{32}-320\.jpg$/));
});

describe("Sketchfab address parsing", () => {
  const id = "82ed9638a1f24d24b7bd301e3bcff57a";
  it("reads a model page address", () => expect(sketchfabIdFrom(`https://sketchfab.com/3d-models/3d-taj-mahal-${id}`)).toBe(id));
  it("reads an embed address", () => expect(sketchfabIdFrom(`https://sketchfab.com/models/${id}/embed`)).toBe(id));
  it("reads a bare id", () => expect(sketchfabIdFrom(id.toUpperCase())).toBe(id));
  it("rejects other sites", () => expect(sketchfabIdFrom(`https://evil.example/3d-models/x-${id}`)).toBeNull());
  it("rejects junk", () => expect(sketchfabIdFrom("hello")).toBeNull());
});

import { smtpFromEnv } from "@/lib/notify";
describe("SMTP configuration", () => {
  it("is off without host, user and password", () => { expect(smtpFromEnv({})).toBeNull(); expect(smtpFromEnv({ SMTP_HOST: "smtp.gmail.com", SMTP_USER: "a@b.com" })).toBeNull(); });
  it("reads a Gmail style setup (port 465 is secure)", () => { const c = smtpFromEnv({ SMTP_HOST: "smtp.gmail.com", SMTP_USER: "me@gmail.com", SMTP_PASS: "x" })!; expect(c.secure).toBe(true); expect(c.port).toBe(465); expect(c.from).toContain("me@gmail.com"); });
  it("port 587 uses STARTTLS (not secure at connect)", () => expect(smtpFromEnv({ SMTP_HOST: "h", SMTP_USER: "u", SMTP_PASS: "p", SMTP_PORT: "587" })!.secure).toBe(false));
  it("uses SMTP_FROM when given", () => expect(smtpFromEnv({ SMTP_HOST: "h", SMTP_USER: "u@x.com", SMTP_PASS: "p", SMTP_FROM: "Tickets <t@x.com>" })!.from).toBe("Tickets <t@x.com>"));
});
