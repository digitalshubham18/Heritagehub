import { HeritageSite } from "@/models/heritage";
import { commonsFile } from "./images";

/**
 * Real photographs for bookable destinations. A destination keeps whatever photos the manager entered; if it has fewer
 * than `want`, the verified, credited photos of the matching heritage-directory entry are appended (never duplicated).
 * Every photo comes back with its photographer and licence where known (needed to reuse Wikimedia Commons images).
 * Results are kept in memory for 10 minutes, so this adds no database work to most requests.
 */
export type Credit = { author?: string; license?: string; licenseUrl?: string; sourceUrl?: string } | null;
type Dir = { url: string; credit: Credit };
const TTL = 10 * 60_000;
const box = globalThis as unknown as { _sp?: Map<string, { at: number; rows: Dir[] }> };
const cache = (box._sp ??= new Map());
const key = (u: string) => commonsFile(u) || u;
const pick = (i: any): Credit => (i && (i.author || i.license || i.sourceUrl) ? { author: i.author, license: i.license, licenseUrl: i.licenseUrl, sourceUrl: i.sourceUrl } : null);

/** Bookable destinations whose heritage-directory entry has a different slug. */
const ALIAS: Record<string, string> = { "qutub-minar": "qutb-complex", "amber-fort": "amer-fort", "vittala-temple-hampi": "vittala-temple" };
async function directoryPhotos(slug: string): Promise<Dir[]> {
  const hit = cache.get(slug);
  if (hit && Date.now() - hit.at < TTL) return hit.rows;
  const site: any = await HeritageSite.findOne({ $or: [{ bookableSlug: slug }, { slug }, ...(ALIAS[slug] ? [{ slug: ALIAS[slug] }] : [])], active: true }).select("images").lean().catch(() => null);
  const rows: Dir[] = (site?.images || []).filter((i: any) => i.thumbUrl || i.url).map((i: any) => ({ url: i.thumbUrl || i.url, credit: pick(i) }));
  cache.set(slug, { at: Date.now(), rows });
  return rows;
}

/** Photos plus a credit for each (same order, `null` when none is recorded). */
export async function withPhotosAndCredits(d: { slug: string; images?: string[]; imageCredits?: any[] }, want = 6): Promise<{ images: string[]; credits: Credit[] }> {
  const own = (d.images || []).filter(Boolean), dir = await directoryPhotos(d.slug);
  const byKey = new Map<string, Credit>();
  for (const r of dir) byKey.set(key(r.url), r.credit);
  for (const c of d.imageCredits || []) if (c?.url) byKey.set(key(c.url), pick(c) || byKey.get(key(c.url)) || null);
  // A photo address typed in by hand can be wrong, and then the card shows an empty picture. If none of the destination's own photos is among the
  // verified directory photos, the verified ones go first so a working picture always leads.
  const dirKeys = new Set(dir.map((r) => key(r.url)));
  const ownVerified = own.some((u) => dirKeys.has(key(u)));
  const head = dir.length && !ownVerified ? dir.slice(0, 2).map((r) => r.url) : [];
  const seen = new Set([...head, ...own].map(key)), images = [...head, ...own];
  for (const r of dir) { if (images.length >= want) break; if (!seen.has(key(r.url))) { seen.add(key(r.url)); images.push(r.url); } }
  return { images, credits: images.map((u) => byKey.get(key(u)) ?? null) };
}
export async function withPhotos<T extends { slug: string; images?: string[]; imageCredits?: any[] }>(d: T, want = 6): Promise<string[]> {
  if ((d.images || []).filter(Boolean).length >= want) return (d.images || []).filter(Boolean);
  return (await withPhotosAndCredits(d, want)).images;
}
