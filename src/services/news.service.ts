import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { normalizePersian } from "@/lib/utils/persian";
import { safeDecode } from "@/lib/utils/slug";

/** فقط خبرهای منتشرشده، حذف‌نشده و با تاریخ انتشار گذشته در سایت عمومی دیده می‌شوند. */
function publicWhere(): Prisma.NewsWhereInput {
  return { status: "PUBLISHED", deletedAt: null, publishedAt: { lte: new Date() } };
}

const listSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  image: true,
  isFeatured: true,
  publishedAt: true,
  category: { select: { name: true, slug: true } },
} satisfies Prisma.NewsSelect;

export type NewsListItem = Prisma.NewsGetPayload<{ select: typeof listSelect }>;

export async function getFeaturedNews(): Promise<NewsListItem | null> {
  const featured = await prisma.news.findFirst({
    where: { ...publicWhere(), isFeatured: true },
    orderBy: { publishedAt: "desc" },
    select: listSelect,
  });
  if (featured) return featured;
  return prisma.news.findFirst({ where: publicWhere(), orderBy: { publishedAt: "desc" }, select: listSelect });
}

/** جدیدترین خبرها؛ خبر ویژه (اگر باشد) اول می‌آید و بقیه بر اساس تاریخ. */
export async function getHomeNews(limit = 5): Promise<NewsListItem[]> {
  const featured = await getFeaturedNews();
  const others = await prisma.news.findMany({
    where: { ...publicWhere(), ...(featured ? { id: { not: featured.id } } : {}) },
    orderBy: { publishedAt: "desc" },
    take: limit - (featured ? 1 : 0),
    select: listSelect,
  });
  return featured ? [featured, ...others] : others;
}

export async function listPublishedNews(params: { q?: string; category?: string; page: number; pageSize: number }) {
  const q = params.q ? normalizePersian(params.q).trim().slice(0, 100) : "";
  const where: Prisma.NewsWhereInput = {
    ...publicWhere(),
    ...(params.category ? { category: { slug: params.category } } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { excerpt: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.news.count({ where }),
    prisma.news.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      select: listSelect,
    }),
  ]);
  return { total, items };
}

export async function listCategoriesWithCounts() {
  const cats = await prisma.category.findMany({ orderBy: { name: "asc" } });
  const counts = await prisma.news.groupBy({ by: ["categoryId"], where: publicWhere(), _count: { _all: true } });
  const map = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  return cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug, count: map.get(c.id) ?? 0 }));
}

export async function getPublishedNewsBySlug(rawSlug: string) {
  const slug = safeDecode(rawSlug).toLowerCase();
  return prisma.news.findFirst({
    where: { ...publicWhere(), slug },
    include: { category: true },
  });
}

export async function getRelatedNews(newsId: string, categoryId: string, limit = 3): Promise<NewsListItem[]> {
  const same = await prisma.news.findMany({
    where: { ...publicWhere(), id: { not: newsId }, categoryId },
    orderBy: { publishedAt: "desc" },
    take: limit,
    select: listSelect,
  });
  if (same.length >= limit) return same;
  const rest = await prisma.news.findMany({
    where: { ...publicWhere(), id: { notIn: [newsId, ...same.map((s) => s.id)] } },
    orderBy: { publishedAt: "desc" },
    take: limit - same.length,
    select: listSelect,
  });
  return [...same, ...rest];
}
