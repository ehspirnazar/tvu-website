import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db/prisma";
import { FIELDS } from "@/content/fields";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const news = await prisma.news.findMany({
    where: { status: "PUBLISHED", deletedAt: null, publishedAt: { lte: new Date() } },
    select: { slug: true, updatedAt: true },
    orderBy: { publishedAt: "desc" },
  });
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/news`, changeFrequency: "daily", priority: 0.8 },
    ...FIELDS.map((f) => ({ url: `${base}/fields/${f.slug}`, priority: 0.5 })),
    ...news.map((n) => ({ url: `${base}/news/${encodeURIComponent(n.slug)}`, lastModified: n.updatedAt, priority: 0.7 })),
  ];
}
