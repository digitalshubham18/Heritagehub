/**
 * Writes the ticket PDF by hand (no PDF library needed): page 1 is the ticket in the same style as the website, page 2 onward holds the booking
 * summary and the visit guidelines. Text uses the standard PDF fonts, so the file is small and opens everywhere. The QR is drawn as vector squares.
 * Characters outside basic Latin are replaced (for example the rupee sign becomes "Rs").
 */
export type TicketPdfData = {
  name: string; place: string; type: string; unesco: boolean;
  reference: string; dateText: string; slotText: string; startText: string; visitors: number; visitorsText: string; windowText: string;
  items: string; totalText: string; guidelines: string[]; hours?: string; link?: string;
  early: number; late: number;
  /** A real JPEG photo of the site (drawn inside the arch). When absent the drawn illustration is used. */
  photo?: PdfPhoto;
};
export type PdfPhoto = { data: Buffer; width: number; height: number; components: 1 | 3 };
export type QrMatrix = { size: number; dark: (row: number, col: number) => boolean };

const MAROON = [0.43, 0.08, 0.14], GOLD = [0.85, 0.64, 0.25], CREAM = [0.97, 0.92, 0.79], INK = [0.15, 0.15, 0.12], GREY = [0.4, 0.4, 0.36], SKY = [0.91, 0.72, 0.64], WHITE = [1, 1, 1], GREEN = [0.12, 0.3, 0.23];
type Font = "F1" | "F2" | "F3" | "F4" | "F5"; // Helvetica, Helvetica-Bold, Times-Bold, Times-Italic, Times-Roman
const BASE: Record<Font, string> = { F1: "Helvetica", F2: "Helvetica-Bold", F3: "Times-Bold", F4: "Times-Italic", F5: "Times-Roman" };

const clean = (s: string) => s.replace(/\u20B9/g, "Rs ").replace(/[\u2013\u2014]/g, "-").replace(/[\u2022\u00B7]/g, "-").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u00D7/g, "x").replace(/[^\x20-\x7E]/g, "?");
const esc = (s: string) => clean(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
/** Rough text width in points (the standard fonts are proportional; this errs on the wide side so wrapped text never runs off the page). */
function tw(s: string, size: number, f: Font) {
  let w = 0;
  for (const c of clean(s)) w += /[iljtf.,:;'|!I()\[\] ]/.test(c) ? 0.3 : /[mwMW@%]/.test(c) ? 0.85 : /[A-Z]/.test(c) ? 0.68 : /[0-9]/.test(c) ? 0.56 : 0.52;
  return w * size * (f === "F2" || f === "F3" ? 1.06 : 1) * (f === "F3" || f === "F4" || f === "F5" ? 0.92 : 1);
}
function wrap(text: string, max: number, size: number, f: Font) {
  const lines: string[] = []; let cur = "";
  for (const word of clean(text).split(/\s+/).filter(Boolean)) { const t = cur ? `${cur} ${word}` : word; if (tw(t, size, f) > max && cur) { lines.push(cur); cur = word; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
}

class Page {
  ops: string[] = [];
  usesPhoto = false;
  constructor(public w: number, public h: number) {}
  private y = (top: number) => (this.h - top).toFixed(2);
  fill(c: number[]) { this.ops.push(`${c.map((v) => v.toFixed(3)).join(" ")} rg`); return this; }
  stroke(c: number[], width = 1) { this.ops.push(`${c.map((v) => v.toFixed(3)).join(" ")} RG ${width} w`); return this; }
  rect(x: number, top: number, w: number, h: number, mode: "f" | "S" | "B" = "f") { this.ops.push(`${x.toFixed(2)} ${(this.h - top - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${mode}`); return this; }
  round(x: number, top: number, w: number, h: number, r: number, mode: "f" | "S" | "B" = "f") {
    const k = 0.5523 * r, X = x, Y = this.h - top - h, p = (a: number, b: number) => `${a.toFixed(2)} ${b.toFixed(2)}`;
    this.ops.push(`${p(X + r, Y)} m ${p(X + w - r, Y)} l ${p(X + w - r + k, Y)} ${p(X + w, Y + r - k)} ${p(X + w, Y + r)} c ${p(X + w, Y + h - r)} l ${p(X + w, Y + h - r + k)} ${p(X + w - r + k, Y + h)} ${p(X + w - r, Y + h)} c ${p(X + r, Y + h)} l ${p(X + r - k, Y + h)} ${p(X, Y + h - r + k)} ${p(X, Y + h - r)} c ${p(X, Y + r)} l ${p(X, Y + r - k)} ${p(X + r - k, Y)} ${p(X + r, Y)} c h ${mode}`);
    return this;
  }
  /** Half circle sitting on a base line (a dome). */
  dome(cx: number, baseTop: number, r: number, mode: "f" | "S" | "B" = "f") {
    const k = 0.5523 * r, b = this.h - baseTop, p = (a: number, c: number) => `${a.toFixed(2)} ${c.toFixed(2)}`;
    this.ops.push(`${p(cx - r, b)} m ${p(cx - r, b + k)} ${p(cx - k, b + r)} ${p(cx, b + r)} c ${p(cx + k, b + r)} ${p(cx + r, b + k)} ${p(cx + r, b)} c h ${mode}`);
    return this;
  }
  poly(pts: [number, number][], mode: "f" | "S" | "B" = "f") { this.ops.push(pts.map(([x, t], i) => `${x.toFixed(2)} ${this.y(t)} ${i ? "l" : "m"}`).join(" ") + ` h ${mode}`); return this; }
  line(x1: number, t1: number, x2: number, t2: number, dash?: number[]) { this.ops.push(`${dash ? `[${dash.join(" ")}] 0 d ` : ""}${x1.toFixed(2)} ${this.y(t1)} m ${x2.toFixed(2)} ${this.y(t2)} l S${dash ? " [] 0 d" : ""}`); return this; }
  text(s: string, x: number, top: number, size: number, f: Font, c: number[] = INK, align: "l" | "c" | "r" = "l") {
    const w = tw(s, size, f), px = align === "c" ? x - w / 2 : align === "r" ? x - w : x;
    this.ops.push(`BT /${f} ${size} Tf ${c.map((v) => v.toFixed(3)).join(" ")} rg ${px.toFixed(2)} ${this.y(top)} Td (${esc(s)}) Tj ET`);
    return this;
  }
  qr(m: QrMatrix, x: number, top: number, size: number, c: number[] = [0.09, 0.23, 0.17]) {
    const cell = size / m.size; this.fill(c);
    for (let r = 0; r < m.size; r++) for (let col = 0; col < m.size; col++) {
      if (!m.dark(r, col)) continue; let run = 1;
      while (col + run < m.size && m.dark(r, col + run)) run++;
      this.rect(x + col * cell, top + r * cell, run * cell + 0.15, cell + 0.15); col += run - 1;
    }
    return this;
  }
}

function silhouette(p: Page, type: string, x: number, w: number, baseTop: number, col: number[], dark: number[]) {
  const cx = x + w / 2; p.fill(col);
  if (type === "fort") { p.rect(x + 12, baseTop - 54, w - 24, 54); for (let i = 0; i < 9; i++) p.rect(x + 12 + i * ((w - 24) / 9), baseTop - 62, (w - 24) / 18, 8); p.rect(cx - 22, baseTop - 100, 44, 100); p.dome(cx, baseTop - 100, 22); p.fill(dark).rect(cx - 9, baseTop - 36, 18, 36); return; }
  if (type === "temple") { for (let i = 0; i < 6; i++) p.rect(cx - (80 - i * 11), baseTop - 16 * (i + 1), (80 - i * 11) * 2, 16); p.fill(dark).rect(cx - 8, baseTop - 30, 16, 30); return; }
  if (type === "museum") { p.rect(x + 24, baseTop - 52, w - 48, 52); for (let i = 0; i < 6; i++) p.fill(dark).rect(x + 34 + i * ((w - 68) / 5.3), baseTop - 48, 8, 48); p.fill(col).dome(cx, baseTop - 52, 38); return; }
  if (type === "archaeological") { for (let i = 0; i < 5; i++) { const ww = 46 - i * 6; p.fill(i % 2 ? col : [0.93, 0.8, 0.7]).rect(cx - ww / 2, baseTop - 30 * (i + 1), ww, 30); } p.fill(col).rect(x + 14, baseTop - 40, 52, 40).rect(x + w - 66, baseTop - 40, 52, 40); return; }
  // monument: dome with four minarets
  p.rect(x + 18, baseTop - 22, w - 36, 22); p.rect(cx - 62, baseTop - 90, 124, 68); p.dome(cx, baseTop - 90, 44); p.rect(cx - 2, baseTop - 148, 4, 22);
  for (const dx of [-98, 98]) { p.fill(col).rect(cx + dx - 8, baseTop - 126, 16, 104); p.dome(cx + dx, baseTop - 126, 10); }
  for (const dx of [-30, 30]) p.dome(cx + dx, baseTop - 90, 14);
  p.fill(dark).round(cx - 14, baseTop - 70, 28, 48, 14);
}

function ticketPage(d: TicketPdfData, m: QrMatrix) {
  const p = new Page(842, 595), TX = 36, TY = 96, TW = 770, TH = 400, LW = 262, SW = 196;
  p.fill(WHITE).rect(0, 0, 842, 595);
  p.fill(CREAM).stroke(GOLD, 3).round(TX, TY, TW, TH, 14, "B");
  p.stroke(MAROON, 0.8).round(TX + 7, TY + 7, TW - 14, TH - 14, 10, "S");
  // left panel: arch window onto a sunset scene
  p.fill(MAROON).rect(TX + 7, TY + 7, LW, TH - 14);
  const ax = TX + 24, aw = LW - 34, atop = TY + 28, abot = TY + TH - 28, mid = ax + aw / 2;
  const archPath = `${ax} ${595 - abot} m ${ax} ${595 - atop - 120} l ${ax} ${595 - atop - 84} ${ax + 40} ${595 - atop - 62} ${ax + 70} ${595 - atop - 48} c ${ax + 100} ${595 - atop - 34} ${mid - 22} ${595 - atop - 16} ${mid} ${595 - atop} c ${mid + 22} ${595 - atop - 16} ${ax + aw - 100} ${595 - atop - 34} ${ax + aw - 70} ${595 - atop - 48} c ${ax + aw - 40} ${595 - atop - 62} ${ax + aw} ${595 - atop - 84} ${ax + aw} ${595 - atop - 120} c ${ax + aw} ${595 - abot} l h`;
  if (d.photo) {
    // The real photo, scaled to cover the arch (centred, never stretched) and clipped to the arch outline, then the gold edge on top.
    const ph = d.photo, bw = aw, bh = abot - atop, sc = Math.max(bw / ph.width, bh / ph.height), iw = ph.width * sc, ih = ph.height * sc;
    p.fill(SKY).ops.push(`q ${archPath} W n ${iw.toFixed(2)} 0 0 ${ih.toFixed(2)} ${(ax + (bw - iw) / 2).toFixed(2)} ${(595 - abot + (bh - ih) / 2).toFixed(2)} cm /Im1 Do Q`);
    p.usesPhoto = true; p.stroke(GOLD, 2.5).ops.push(`${archPath} S`);
  } else {
    p.fill(SKY).stroke(GOLD, 2.5);
    p.ops.push(`${archPath} B`);
    p.fill([0.98, 0.85, 0.55]).dome(ax + aw - 52, atop + 150, 20); // low sun
    silhouette(p, d.type, ax, aw, abot - 52, [0.97, 0.9, 0.78], [0.63, 0.4, 0.36]);
    p.fill([0.43, 0.3, 0.27]).rect(ax, abot - 52, aw, 52); p.fill([0.85, 0.62, 0.55]).rect(ax, abot - 52, aw, 4);
    p.fill(GOLD).rect(ax + aw / 2 - 30, abot - 28, 60, 2);
  }
  // centre
  const cx0 = TX + 7 + LW + 8, cw = TW - 14 - LW - SW - 16, cmid = cx0 + cw / 2;
  p.fill(MAROON).dome(cmid, TY + 58, 13).rect(cmid - 1.5, TY + 32, 3, 13);
  for (const dx of [-24, 24]) { p.rect(cmid + dx - 2.5, TY + 36, 5, 22).dome(cmid + dx, TY + 36, 2.5); }
  p.rect(cmid - 18, TY + 58, 36, 3);
  p.text("HeritageHub", cmid, TY + 78, 24, "F3", MAROON, "c");
  p.stroke(GOLD, 1).line(cmid - 70, TY + 88, cmid + 70, TY + 88);
  if (d.unesco) p.text("UNESCO World Heritage Site", cmid, TY + 112, 12, "F5", MAROON, "c"); else p.text(d.type.charAt(0).toUpperCase() + d.type.slice(1) + " of India", cmid, TY + 112, 12, "F5", MAROON, "c");
  let size = 40; while (size > 20 && tw(d.name, size, "F3") > cw - 12) size -= 2;
  const lines = tw(d.name, size, "F3") > cw - 12 ? wrap(d.name, cw - 12, 24, "F3") : [d.name], ls = lines.length > 1 ? 24 : size;
  lines.slice(0, 2).forEach((l, i) => p.text(l, cmid, TY + 160 + i * (ls + 4), ls, "F3", MAROON, "c"));
  const afterName = TY + 160 + (Math.min(lines.length, 2) - 1) * (ls + 4);
  p.text(d.place, cmid, afterName + 30, 12, "F5", INK, "c");
  p.stroke(MAROON, 0.8).line(cx0 + 14, afterName + 50, cx0 + cw - 14, afterName + 50);
  const colw = (cw - 28) / 3, rowTop = afterName + 78;
  [["Date", d.dateText], ["Entry time", d.startText], ["Visitors", d.visitorsText]].forEach(([k, v], i) => {
    const x = cx0 + 14 + i * colw; if (i) p.stroke(MAROON, 0.5).line(x - 4, rowTop - 14, x - 4, rowTop + 22);
    p.text(k, x, rowTop - 2, 9, "F1", GREY); let vs = 12; while (vs > 8 && tw(v, vs, "F2") > colw - 8) vs -= 1; p.text(v, x, rowTop + 14, vs, "F2", INK);
  });
  p.fill(GREEN).round(cx0 + 14, TY + TH - 74, cw - 28, 26, 6).text(d.windowText, cmid, TY + TH - 56, 11, "F2", WHITE, "c");
  p.text(`Booking ${d.reference}`, cmid, TY + TH - 28, 9, "F1", GREY, "c");
  // stub
  const sx = TX + TW - 7 - SW, smid = sx + SW / 2;
  p.stroke(INK, 1).line(sx, TY + 12, sx, TY + TH - 12, [4, 3]);
  p.fill(MAROON).round(sx + 22, TY + 38, SW - 44, 40, 14).text("ENTRY TICKET", smid, TY + 64, 17, "F3", CREAM, "c");
  p.fill(WHITE).rect(smid - 72, TY + 98, 144, 144).qr(m, smid - 64, TY + 106, 128);
  p.text(d.reference, smid, TY + 268, 12, "F2", INK, "c");
  p.stroke(GOLD, 1).line(sx + 24, TY + 282, sx + SW - 24, TY + 282);
  p.text(d.visitors > 1 ? `Valid for one-time entry` : "Valid for one-time entry", smid, TY + 304, 12, "F4", INK, "c");
  if (d.visitors > 1) p.text(`Admits ${d.visitors} visitors`, smid, TY + 320, 10, "F1", GREY, "c");
  p.fill(MAROON).rect(sx + 8, TY + TH - 62, SW - 15, 55);
  p.text("Scan this QR at the gate", smid, TY + TH - 38, 10, "F1", CREAM, "c").text("with a valid photo ID", smid, TY + TH - 24, 10, "F1", CREAM, "c");
  p.text("Details and guidelines are on the next page.", 421, 560, 10, "F1", GREY, "c");
  return p;
}

function guidePages(d: TicketPdfData) {
  const pages: Page[] = []; let p!: Page, y = 0;
  const M = 48, W = 595 - M * 2;
  const next = (first = false) => {
    p = new Page(595, 842); pages.push(p); p.fill(MAROON).rect(0, 0, 595, 74);
    p.text("HeritageHub", M, 34, 20, "F3", CREAM).text(first ? "Your visit: summary and guidelines" : "Visit guidelines (continued)", M, 56, 12, "F5", CREAM);
    p.text(d.reference, 595 - M, 44, 13, "F2", CREAM, "r"); y = 104;
  };
  const need = (h: number) => { if (y + h > 806) next(); };
  const heading = (t: string) => { need(40); p.text(t, M, y, 15, "F3", MAROON); p.stroke(GOLD, 1).line(M, y + 6, M + W, y + 6); y += 26; };
  const para = (t: string, size = 11, c = INK, f: Font = "F1", indent = 0) => { for (const l of wrap(t, W - indent, size, f)) { need(size + 6); p.text(l, M + indent, y, size, f, c); y += size + 5; } };
  const bullet = (t: string) => { const ls = wrap(t, W - 18, 11, "F1"); need(ls.length * 16); ls.forEach((l, i) => { if (!i) p.fill(MAROON).rect(M + 3, y - 7, 4, 4); p.text(l, M + 16, y, 11, "F1"); y += 16; }); y += 2; };
  next(true);
  p.text(d.name, M, y, 24, "F3", MAROON); y += 22; p.text(d.place, M, y, 12, "F5", GREY); y += 28;
  const rows: [string, string][] = [["Date", d.dateText], ["Slot", d.slotText], ["Entry window", d.windowText.replace(/^Entry allowed /, "")], ["Visitors", String(d.visitors)], ["Tickets", d.items], ["Total paid", d.totalText]];
  p.fill(CREAM).stroke(GOLD, 1).round(M, y - 14, W, rows.length * 22 + 12, 8, "B"); y += 6;
  for (const [k, v] of rows) { p.text(k, M + 14, y, 10, "F1", GREY); p.text(v, M + 130, y, 11, "F2", INK); y += 22; }
  y += 18;
  heading("Before you leave home");
  bullet("Keep this ticket's QR on your phone (screen brightness up) or print this page. One QR admits everyone on the booking, one entry each.");
  bullet("Carry a valid government photo ID. Staff may ask to see it with the ticket.");
  for (const g of d.guidelines.filter((x) => !/photo id/i.test(x))) bullet(g);
  y += 8; heading("Arriving at the gate");
  bullet(`Your entry window is shown on the ticket. Entry opens ${d.early} minutes before your slot and stays open ${d.late} minutes after it ends.`);
  bullet("Arriving early or late? Gate staff can move you to the next slot that has room, if seats are free.");
  if (d.hours) bullet(`Site timings: ${d.hours}.`);
  y += 8; heading("Changes and cancellation");
  bullet("You can move to another slot on the same day once, free of charge, from your ticket page until your slot starts.");
  bullet("To cancel, open your ticket on the website. Any refund follows the site's cancellation policy, which is shown there.");
  if (d.link) { y += 8; heading("Open your ticket online"); para(d.link, 10, MAROON, "F1"); }
  y += 4; para("This document is your entry ticket. Each QR can be used for one entry per visitor. If you did not make this booking, ignore this email.", 9, GREY);
  return pages;
}

export function buildTicketPdf(d: TicketPdfData, qr: QrMatrix): Buffer {
  const pages = [ticketPage(d, qr), ...guidePages(d)];
  const objs: (string | Buffer)[] = ["", ""]; // 1 catalog, 2 page tree
  (Object.keys(BASE) as Font[]).forEach((f) => objs.push(`<< /Type /Font /Subtype /Type1 /BaseFont /${BASE[f]} /Encoding /WinAnsiEncoding >>`)); // 3..7
  const ph = d.photo;
  if (ph) objs.push(Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${ph.width} /Height ${ph.height} /ColorSpace /${ph.components === 1 ? "DeviceGray" : "DeviceRGB"} /BitsPerComponent 8 /Filter /DCTDecode /Length ${ph.data.length} >>\nstream\n`, "latin1"), ph.data, Buffer.from("\nendstream", "latin1")])); // 8: the JPEG, embedded as is
  const kids: number[] = [];
  for (const pg of pages) {
    const stream = Buffer.from(pg.ops.join("\n"), "latin1"), cid = objs.length + 2, pid = objs.length + 1;
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pg.w} ${pg.h}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R /F5 7 0 R >>${pg.usesPhoto && ph ? " /XObject << /Im1 8 0 R >>" : ""} >> /Contents ${cid} 0 R >>`);
    objs.push(Buffer.concat([Buffer.from(`<< /Length ${stream.length} >>\nstream\n`, "latin1"), stream, Buffer.from("\nendstream", "latin1")]));
    kids.push(pid);
  }
  objs[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objs[1] = `<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] >>`;
  const parts: Buffer[] = [Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "latin1")], offsets: number[] = [];
  let pos = parts[0].length;
  objs.forEach((o, i) => { const b = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`, "latin1"), Buffer.isBuffer(o) ? o : Buffer.from(o, "latin1"), Buffer.from("\nendobj\n", "latin1")]); offsets.push(pos); pos += b.length; parts.push(b); });
  const xref = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF\n`;
  parts.push(Buffer.from(xref, "latin1"));
  return Buffer.concat(parts);
}
