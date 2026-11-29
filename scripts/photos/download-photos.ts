/**
 * Copies site photos from Wikimedia Commons to your own host so pages never wait on Wikimedia.
 *
 *   npm run photos:download                      the 7 bookable sites (default)
 *   npm run photos:download -- --slugs=taj-mahal,red-fort
 *   npm run photos:download -- --all             every directory entry that has photos (large: thousands of files)
 *   npm run photos:download -- --dry             list what would be downloaded and stop
 *
 * Files go to public/site-photos/<hash>-<width>.jpg and src/data/local-photos.json records which widths exist.
 * Deploy the public/site-photos folder (and the JSON) with the app. Credits still apply: the photographer and licence
 * stay in the database and are shown under every photo.
 * Be polite to Wikimedia: one request at a time, with a pause, a descriptive User-Agent, and backing off when asked.
 */
import fs from "node:fs";
import path from "node:path";
import { commonsFile, localName, remotePhotoUrl } from "../../src/lib/images";

const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "public/site-photos"), MANIFEST = path.join(ROOT, "src/data/local-photos.json");
const WIDTHS = [320, 640, 1280];
const args = process.argv.slice(2), flag = (n: string) => args.includes(`--${n}`), val = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const UA = `HeritageHub/1.0 (photo cache; ${process.env.PLATFORM_CONTACT_EMAIL || "set PLATFORM_CONTACT_EMAIL"})`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const BOOKABLE = ["taj-mahal", "agra-fort", "red-fort", "amber-fort", "qutub-minar", "vittala-temple-hampi", "national-museum-delhi"];

function collectFiles(): { slug: string; file: string }[] {
  const cat = JSON.parse(fs.readFileSync(path.join(ROOT, "data/heritage-catalogue.json"), "utf8"));
  const rows: any[] = Array.isArray(cat) ? cat : cat.sites || cat.items || Object.values(cat)[0];
  const want = flag("all") ? null : new Set((val("slugs") || BOOKABLE.join(",")).split(",").map((s) => s.trim()));
  const out: { slug: string; file: string }[] = [];
  for (const r of rows) {
    if (want && !want.has(r.slug) && !want.has(r.bookableSlug)) continue;
    for (const i of r.images || []) { const f = commonsFile(i.thumbUrl || i.url || ""); if (f) out.push({ slug: r.slug, file: f }); }
  }
  // The photos typed into the seed data for the bookable sites.
  if (!flag("all")) {
    const seed = fs.readFileSync(path.join(ROOT, "scripts/seed.ts"), "utf8");
    for (const m of seed.matchAll(/wm\(\s*"([^"]+)"/g)) out.push({ slug: "(seed)", file: m[1].replace(/ /g, "_") });
  }
  const seen = new Set<string>();
  return out.filter((x) => (seen.has(x.file) ? false : (seen.add(x.file), true)));
}

async function download(url: string, tries = 4): Promise<Buffer | null> {
  for (let a = 1; a <= tries; a++) {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "image/*" } }).catch(() => null);
    if (res?.ok && (res.headers.get("content-type") || "").startsWith("image/")) { const b = Buffer.from(await res.arrayBuffer()); return b.length > 1000 ? b : null; }
    if (res && (res.status === 429 || res.status >= 500)) { const wait = Number(res.headers.get("retry-after")) * 1000 || 2000 * a * a; console.log(`  waiting ${Math.round(wait / 1000)}s (HTTP ${res.status})`); await sleep(wait); continue; }
    return null; // 400/404: this width does not exist (for example larger than the original)
  }
  return null;
}

async function main() {
  const files = collectFiles();
  console.log(`${files.length} photos × ${WIDTHS.length} sizes${flag("dry") ? " (dry run)" : ""}`);
  if (flag("dry")) { files.slice(0, 25).forEach((f) => console.log(" ", f.slug, f.file)); if (files.length > 25) console.log(`  ...and ${files.length - 25} more`); return; }
  fs.mkdirSync(OUT, { recursive: true });
  const manifest: Record<string, number[]> = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};
  let got = 0, skipped = 0, failed = 0;
  for (const { file } of files) {
    const have = new Set<number>(manifest[file] || []);
    for (const w of WIDTHS) {
      const dest = path.join(ROOT, "public", localName(file, w));
      if (fs.existsSync(dest) && have.has(w)) { skipped++; continue; }
      const url = remotePhotoUrl(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}`, w)!;
      const buf = await download(url);
      await sleep(400);
      if (!buf) { failed++; console.log(`  missing ${w}px: ${file}`); continue; }
      fs.writeFileSync(dest, buf); have.add(w); got++; console.log(`  saved ${w}px ${file}`);
    }
    if (have.size) manifest[file] = [...have].sort((a, b) => a - b);
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1)); // saved as we go, so an interrupted run keeps its progress
  }
  console.log(`Done: ${got} downloaded, ${skipped} already there, ${failed} unavailable. Deploy public/site-photos and src/data/local-photos.json.`);
}
main().catch((e) => { console.error(e); process.exit(1); });
