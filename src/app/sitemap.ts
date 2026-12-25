import type { MetadataRoute } from "next";
import { isDemoMode } from "@/lib/env";
import { connectDB } from "@/lib/db/mongoose";
import { News } from "@/models";
import { getPublicFields } from "@/services/public-content.service";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const fields = await getPublicFields();
  const staticEntries: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/news`, changeFrequency: "daily", priority: 0.8 },
    ...fields.map((f) => ({ url: `${base}/fields/${encodeURIComponent(f.slug)}`, priority: 0.5 })),
  ];
  // در حالت demo هیچ اتصال دیتابیسی برقرار نمی‌شود؛ نقشه سایت فقط مسیرهای ثابت را دارد.
  if (isDemoMode()) return staticEntries;
  await connectDB();
  const news = await News.find({ status: "PUBLISHED", deletedAt: null, publishedAt: { $lte: new Date() } })
    .select("slug updatedAt")
    .sort({ publishedAt: -1 })
    .lean<Array<{ slug: string; updatedAt: Date }>>();
  return [
    ...staticEntries,
    ...news.map((n) => ({ url: `${base}/news/${encodeURIComponent(n.slug)}`, lastModified: n.updatedAt, priority: 0.7 })),
  ];
}
