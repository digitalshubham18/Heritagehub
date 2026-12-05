import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/app-url";
import { connectDB } from "@/lib/db";
import { Destination } from "@/models";

export const dynamic = "force-dynamic";

/** Every public page, plus one entry per bookable site, so search engines find them. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl(), now = new Date();
  const pages = ["", "/destinations", "/heritage", "/crowd-status", "/plan", "/passes", "/groups", "/about", "/contact", "/operators"].map((p) => ({ url: `${base}${p}`, lastModified: now, changeFrequency: "daily" as const, priority: p === "" ? 1 : 0.7 }));
  // Policy and help pages change rarely, so they get a lower priority and a slower update rate.
  const info = ["/faq", "/privacy", "/terms", "/refund-policy", "/security", "/cookies", "/accessibility"].map((p) => ({ url: `${base}${p}`, lastModified: now, changeFrequency: "monthly" as const, priority: p === "/faq" ? 0.5 : 0.3 }));
  try {
    await connectDB();
    const sites: any[] = await Destination.find({ active: { $ne: false } }).select("slug updatedAt").lean();
    return [...pages, ...info, ...sites.map((d) => ({ url: `${base}/destinations/${d.slug}`, lastModified: d.updatedAt || now, changeFrequency: "daily" as const, priority: 0.9 }))];
  } catch { return [...pages, ...info]; }
}