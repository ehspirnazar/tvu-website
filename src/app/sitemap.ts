import type { MetadataRoute } from "next";
import { isDemoMode } from "@/lib/env";
import { connectDB } from "@/lib/db/mongoose";
import { Announcement, Event, News } from "@/models";
import { getPublicFields } from "@/services/public-content.service";
import { publicAnnouncementWhere, publicEventWhere } from "@/lib/content/public-visibility";
import { getDemoPublicAnnouncements, getDemoPublicEvents, getDemoPublicNews } from "@/lib/demo/fixtures";

export const dynamic = "force-dynamic";

type SlugUpdated = { slug: string; updatedAt: Date };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const fields = await getPublicFields();
  const staticEntries: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/news`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/announcements`, changeFrequency: "daily", priority: 0.75 },
    { url: `${base}/events`, changeFrequency: "weekly", priority: 0.7 },
    ...fields.map((f) => ({ url: `${base}/fields/${encodeURIComponent(f.slug)}`, priority: 0.5 })),
  ];
  // در حالت demo هیچ اتصال دیتابیسی برقرار نمی‌شود؛ نقشه سایت از محتوای نمونه ثابت ساخته می‌شود.
  if (isDemoMode()) {
    return [
      ...staticEntries,
      ...getDemoPublicNews().map((n) => ({
        url: `${base}/news/${encodeURIComponent(n.slug)}`,
        lastModified: n.updatedAt,
        priority: 0.7,
      })),
      ...getDemoPublicAnnouncements().map((a) => ({
        url: `${base}/announcements/${encodeURIComponent(a.slug)}`,
        lastModified: a.updatedAt,
        priority: 0.65,
      })),
      ...getDemoPublicEvents().map((e) => ({
        url: `${base}/events/${encodeURIComponent(e.slug)}`,
        lastModified: e.updatedAt,
        priority: 0.6,
      })),
    ];
  }
  await connectDB();
  const [news, announcements, events] = await Promise.all([
    News.find({ status: "PUBLISHED", deletedAt: null, publishedAt: { $lte: new Date() } })
      .select("slug updatedAt")
      .sort({ publishedAt: -1 })
      .lean<SlugUpdated[]>(),
    Announcement.find(publicAnnouncementWhere())
      .select("slug updatedAt")
      .sort({ publishedAt: -1 })
      .lean<SlugUpdated[]>(),
    Event.find(publicEventWhere())
      .select("slug updatedAt")
      .sort({ startAt: 1 })
      .lean<SlugUpdated[]>(),
  ]);
  return [
    ...staticEntries,
    ...news.map((n) => ({ url: `${base}/news/${encodeURIComponent(n.slug)}`, lastModified: n.updatedAt, priority: 0.7 })),
    ...announcements.map((a) => ({
      url: `${base}/announcements/${encodeURIComponent(a.slug)}`,
      lastModified: a.updatedAt,
      priority: 0.65,
    })),
    ...events.map((e) => ({ url: `${base}/events/${encodeURIComponent(e.slug)}`, lastModified: e.updatedAt, priority: 0.6 })),
  ];
}
