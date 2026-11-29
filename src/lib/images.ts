import { createHash } from "crypto";
import localManifest from "@/data/local-photos.json";

/**
 * Photo URL helpers. Wikimedia "Special:FilePath" links redirect through two servers and return the full-size file,
 * which is the main reason photos felt slow. A direct thumbnail URL on upload.wikimedia.org is cached on a CDN and
 * is a fraction of the size. The path is derived from the file name (md5), so no network call is needed.
 * Works on the server and the browser (the browser build uses the pure-JS md5 below).
 */
const WIDTHS = [320, 640, 800, 1280] as const;
export type ThumbW = (typeof WIDTHS)[number];

function md5Hex(s: string): string {
  if (typeof window === "undefined") return createHash("md5").update(s).digest("hex");
  return md5Js(s);
}

/** Returns the file name inside a Commons URL (Special:FilePath/NAME or .../commons/x/xy/NAME or thumb/.../NAME/Wpx-NAME), or null. */
export function commonsFile(url: string): string | null {
  try {
    const u = new URL(url);
    const p = u.pathname;
    let m = p.match(/\/wiki\/Special:FilePath\/(.+)$/i);
    if (m) return decodeURIComponent(m[1]).replace(/ /g, "_");
    m = p.match(/\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)\//);
    if (m) return decodeURIComponent(m[1]);
    m = p.match(/\/wikipedia\/commons\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)$/);
    if (m) return decodeURIComponent(m[1]);
  } catch { /* not a URL */ }
  return null;
}

/**
 * Photos copied to this site by `npm run photos:download` live in /public/site-photos and are listed in src/data/local-photos.json
 * as { "<Commons file name>": [widths saved] }. They are served from your own host, so a Wikimedia slowdown never reaches visitors.
 */
const LOCAL = localManifest as Record<string, number[]>;
export const localName = (file: string, w: number) => `/site-photos/${md5Hex(file)}-${w}.jpg`;
function localFor(file: string, width: number): string | null {
  const have = LOCAL[file];
  if (!have?.length) return null;
  const sorted = [...have].sort((a, b) => a - b);
  return localName(file, sorted.find((x) => x >= width) ?? sorted[sorted.length - 1]);
}

/** Direct CDN thumbnail of a Commons image at the nearest standard width (always the remote copy; used by the download script). */
export function remotePhotoUrl(url: string | undefined, width: number): string | undefined {
  if (!url) return url;
  const file = commonsFile(url);
  if (!file) return url;
  const w = WIDTHS.find((x) => x >= width) ?? 1280;
  const h = md5Hex(file), enc = encodeURIComponent(file).replace(/%2F/g, "/");
  const ext = file.split(".").pop()?.toLowerCase();
  const tail = ext === "svg" ? `${w}px-${enc}.png` : ext === "tif" || ext === "tiff" ? `${w}px-${enc}.jpg` : `${w}px-${enc}`;
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${h[0]}/${h.slice(0, 2)}/${enc}/${tail}`;
}
/** The photo at the nearest width: our own copy when one was downloaded, otherwise the Wikimedia CDN thumbnail. */
export function photoUrl(url: string | undefined, width: number): string | undefined {
  if (!url) return url;
  const file = commonsFile(url);
  return (file && localFor(file, width)) || remotePhotoUrl(url, width);
}
/** srcset for responsive loading: phones fetch 320 to 640 px, desktops 800 to 1280 px. */
export function photoSrcSet(url: string | undefined): string | undefined {
  const file = url ? commonsFile(url) : null;
  if (!url || !file) return undefined;
  if (LOCAL[file]?.length) return [...LOCAL[file]].sort((a, b) => a - b).map((w) => `${localName(file, w)} ${w}w`).join(", ");
  return ([320, 640, 800, 1280] as const).map((w) => `${photoUrl(url, w)} ${w}w`).join(", ");
}

/* Compact MD5 (browser fallback; Node uses crypto). */
function md5Js(str: string): string {
  const rl = (n: number, c: number) => (n << c) | (n >>> (32 - c));
  const add = (x: number, y: number) => (x + y) | 0;
  const utf8 = unescape(encodeURIComponent(str));
  const n = utf8.length, words: number[] = [];
  for (let i = 0; i < n; i++) words[i >> 2] |= utf8.charCodeAt(i) << ((i % 4) * 8);
  words[n >> 2] |= 0x80 << ((n % 4) * 8);
  const len = (((n + 8) >> 6) + 1) * 16;
  for (let i = 0; i < len; i++) words[i] = words[i] | 0;
  words[len - 2] = n * 8;
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0);
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  let a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476;
  for (let o = 0; o < len; o += 16) {
    let a = a0, b = b0, c = c0, d = d0;
    for (let i = 0; i < 64; i++) {
      let f: number, g: number;
      if (i < 16) { f = (b & c) | (~b & d); g = i; }
      else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
      else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (b | ~d); g = (7 * i) % 16; }
      const t = d; d = c; c = b;
      b = add(b, rl(add(add(a, f), add(K[i], words[o + g])), S[(i >> 4) * 4 + (i % 4)]));
      a = t;
    }
    a0 = add(a0, a); b0 = add(b0, b); c0 = add(c0, c); d0 = add(d0, d);
  }
  return [a0, b0, c0, d0].map((v) => Array.from({ length: 4 }, (_, i) => ((v >>> (i * 8)) & 255).toString(16).padStart(2, "0")).join("")).join("");
}
