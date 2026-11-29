/**
 * Makes sure every bookable destination has at least 4 verified, freely licensed real photos.
 *   npm run heritage:topup            (needs internet, MONGODB_URI and HERITAGE_CONTACT in .env.local)
 * 1. links each destination to its heritage-directory entry (so the directory's credited photos show on the destination),
 * 2. searches Wikimedia Commons for more photos of the site and keeps only those that pass the same checks as heritage:photo
 *    (exists, real photo, at least 800 px wide, free licence with author recorded),
 * 3. saves them on the heritage entry (up to 8) and copies them onto the destination so the 3D gallery and Real photos tab use them.
 */
import mongoose from "mongoose";
import { connectDB } from "../../src/lib/db";
import { Destination } from "../../src/models";
import { HeritageSite } from "../../src/models/heritage";
import { COMMONS, getJson, verifyCommonsFiles } from "./wiki";

const WANT = 4, KEEP = 8;
// destination slug -> [heritage-directory slug, Commons search words]
const SITES: Record<string, [string, string[]]> = {
  "taj-mahal": ["taj-mahal", ["Taj Mahal Agra"]],
  "agra-fort": ["agra-fort", ["Agra Fort"]],
  "red-fort": ["red-fort", ["Red Fort Delhi", "Lal Qila Delhi"]],
  "amber-fort": ["amer-fort", ["Amer Fort Jaipur", "Amber Fort Jaipur"]],
  "qutub-minar": ["qutb-complex", ["Qutub Minar Delhi", "Qutb Minar"]],
  "vittala-temple-hampi": ["vittala-temple", ["Vittala Temple Hampi", "Vijaya Vitthala Temple Hampi"]],
  "national-museum-delhi": ["national-museum-delhi", ["National Museum New Delhi"]],
};

(async () => {
  await connectDB();
  for (const [destSlug, [herSlug, queries]] of Object.entries(SITES)) {
    const dest: any = await Destination.findOne({ slug: destSlug });
    const site: any = await HeritageSite.findOne({ slug: herSlug, active: true });
    if (!dest) { console.log(`- ${destSlug}: no destination with this slug, skipped`); continue; }
    if (!site) { console.log(`- ${destSlug}: no heritage entry "${herSlug}" (find it with: npx tsx scripts/heritage/find.ts "${dest.name}"), skipped`); continue; }
    if (!site.bookableSlug) { site.bookableSlug = destSlug; }
    const have = new Set<string>((site.images || []).map((i: any) => String(i.file || "").replace(/^File:/, "").replace(/_/g, " ")));
    if ((site.images || []).length < WANT) {
      const names: string[] = [];
      for (const q of queries) {
        const j: any = await getJson(COMMONS({ action: "query", list: "search", srsearch: `${q} filetype:bitmap`, srnamespace: 6, srlimit: 30 }));
        for (const r of j.query?.search || []) names.push(String(r.title).replace(/^File:/, ""));
      }
      const ok = await verifyCommonsFiles(names.filter((n) => !have.has(n.replace(/_/g, " "))));
      for (const p of ok.values()) { if ((site.images || []).length >= KEEP) break; site.images.push(p); }
    }
    await site.save();
    const photos = (site.images || []).slice(0, KEEP);
    if (photos.length) {
      dest.images = photos.map((i: any) => i.thumbUrl || i.url);
      dest.imageCredits = photos.map((i: any) => ({ url: i.thumbUrl || i.url, author: i.author, license: i.license, licenseUrl: i.licenseUrl, sourceUrl: i.sourceUrl }));
      await dest.save();
    }
    console.log(`${photos.length >= WANT ? "OK " : "LOW"} ${destSlug}: ${photos.length} verified photo(s)${photos.length < WANT ? " (fewer than " + WANT + "; add more with npm run heritage:photo)" : ""}`);
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
