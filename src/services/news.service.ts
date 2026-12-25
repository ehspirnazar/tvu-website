import "server-only";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { News, NewsCategory } from "@/models";
import { normalizePersian } from "@/lib/utils/persian";
import { safeDecode } from "@/lib/utils/slug";
import { escapeRegExp } from "@/lib/utils/regex";
import { isDemoMode } from "@/lib/env";
import {
  DEMO_NEWS_CATEGORIES,
  demoMatchesQuery,
  getDemoPublicNews,
  type DemoNews,
} from "@/lib/demo/fixtures";

export type NewsListItem = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  image: string | null;
  isFeatured: boolean;
  publishedAt: Date | null;
  category: { name: string; slug: string };
};

type LeanNews = {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  excerpt: string;
  image: string | null;
  isFeatured: boolean;
  publishedAt: Date | null;
  categoryId: Types.ObjectId;
};

type LeanCategory = { _id: Types.ObjectId; name: string; slug: string };

/** فقط خبرهای منتشرشده، حذف‌نشده و با تاریخ انتشار گذشته در سایت عمومی دیده می‌شوند. */
function publicWhere() {
  return { status: "PUBLISHED" as const, deletedAt: null, publishedAt: { $lte: new Date() } };
}

async function categoryMapFor(ids: Types.ObjectId[]): Promise<Map<string, LeanCategory>> {
  if (ids.length === 0) return new Map();
  const cats = await NewsCategory.find({ _id: { $in: ids } }).select("name slug").lean<LeanCategory[]>();
  return new Map(cats.map((c) => [c._id.toString(), c]));
}

function toListItem(n: LeanNews, cat: LeanCategory | undefined): NewsListItem {
  return {
    id: n._id.toString(),
    title: n.title,
    slug: n.slug,
    excerpt: n.excerpt,
    image: n.image ?? null,
    isFeatured: n.isFeatured,
    publishedAt: n.publishedAt ?? null,
    category: { name: cat?.name ?? "", slug: cat?.slug ?? "" },
  };
}

async function mapList(items: LeanNews[]): Promise<NewsListItem[]> {
  const map = await categoryMapFor(items.map((n) => n.categoryId));
  return items.map((n) => toListItem(n, map.get(n.categoryId.toString())));
}

const listFields = "title slug excerpt image isFeatured publishedAt categoryId";

function demoCategoryFor(categoryId: string) {
  return DEMO_NEWS_CATEGORIES.find((c) => c.id === categoryId);
}

function demoToListItem(n: DemoNews): NewsListItem {
  const cat = demoCategoryFor(n.categoryId);
  return {
    id: n.id,
    title: n.title,
    slug: n.slug,
    excerpt: n.excerpt,
    image: n.image ?? null,
    isFeatured: n.isFeatured,
    publishedAt: n.publishedAt ?? null,
    category: { name: cat?.name ?? "", slug: cat?.slug ?? "" },
  };
}

export async function getFeaturedNews(): Promise<NewsListItem | null> {
  if (isDemoMode()) {
    const items = getDemoPublicNews();
    const featured = items.find((n) => n.isFeatured) ?? items[0];
    return featured ? demoToListItem(featured) : null;
  }
  await connectDB();
  let doc = await News.findOne({ ...publicWhere(), isFeatured: true })
    .sort({ publishedAt: -1 })
    .select(listFields)
    .lean<LeanNews | null>();
  if (!doc) {
    doc = await News.findOne(publicWhere()).sort({ publishedAt: -1 }).select(listFields).lean<LeanNews | null>();
  }
  if (!doc) return null;
  const [item] = await mapList([doc]);
  return item ?? null;
}

/** جدیدترین خبرها؛ خبر ویژه (اگر باشد) اول می‌آید و بقیه بر اساس تاریخ. */
export async function getHomeNews(limit = 5): Promise<NewsListItem[]> {
  if (isDemoMode()) {
    const items = getDemoPublicNews();
    const featured = items.find((n) => n.isFeatured) ?? items[0];
    if (!featured) return [];
    const rest = items.filter((n) => n.id !== featured.id).slice(0, Math.max(limit - 1, 0));
    return [featured, ...rest].slice(0, Math.max(limit, 0)).map(demoToListItem);
  }
  await connectDB();
  const featured = await getFeaturedNews();
  const filter = { ...publicWhere(), ...(featured ? { _id: { $ne: featured.id } } : {}) };
  const others = await News.find(filter)
    .sort({ publishedAt: -1 })
    .limit(Math.max(limit - (featured ? 1 : 0), 0))
    .select(listFields)
    .lean<LeanNews[]>();
  const rest = await mapList(others);
  return featured ? [featured, ...rest] : rest;
}

export async function listPublishedNews(params: { q?: string; category?: string; page: number; pageSize: number }) {
  if (isDemoMode()) {
    const q = params.q ? normalizePersian(params.q).trim().slice(0, 100) : "";
    let items = getDemoPublicNews();
    if (params.category) {
      const category = DEMO_NEWS_CATEGORIES.find((c) => c.slug === params.category);
      if (!category) return { total: 0, items: [] as NewsListItem[] };
      items = items.filter((n) => n.categoryId === category.id);
    }
    if (q) items = items.filter((n) => demoMatchesQuery(q, [n.title, n.excerpt]));
    const start = (params.page - 1) * params.pageSize;
    return {
      total: items.length,
      items: items.slice(start, start + params.pageSize).map(demoToListItem),
    };
  }
  await connectDB();
  const q = params.q ? normalizePersian(params.q).trim().slice(0, 100) : "";
  const filter: Record<string, unknown> = { ...publicWhere() };

  if (params.category) {
    const category = await NewsCategory.findOne({ slug: params.category }).select("_id").lean<{ _id: Types.ObjectId } | null>();
    if (!category) return { total: 0, items: [] as NewsListItem[] };
    filter.categoryId = category._id;
  }
  if (q) {
    const rx = new RegExp(escapeRegExp(q), "i");
    filter.$or = [{ title: rx }, { excerpt: rx }];
  }

  const [total, docs] = await Promise.all([
    News.countDocuments(filter),
    News.find(filter)
      .sort({ publishedAt: -1 })
      .skip((params.page - 1) * params.pageSize)
      .limit(params.pageSize)
      .select(listFields)
      .lean<LeanNews[]>(),
  ]);
  return { total, items: await mapList(docs) };
}

export async function listCategoriesWithCounts() {
  if (isDemoMode()) {
    const counts = new Map<string, number>();
    for (const n of getDemoPublicNews()) counts.set(n.categoryId, (counts.get(n.categoryId) ?? 0) + 1);
    return DEMO_NEWS_CATEGORIES.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      count: counts.get(c.id) ?? 0,
    }));
  }
  await connectDB();
  const [cats, counts] = await Promise.all([
    NewsCategory.find().sort({ name: 1 }).select("name slug").lean<LeanCategory[]>(),
    News.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: publicWhere() },
      { $group: { _id: "$categoryId", count: { $sum: 1 } } },
    ]),
  ]);
  const map = new Map(counts.map((c) => [c._id.toString(), c.count]));
  return cats.map((c) => ({ id: c._id.toString(), name: c.name, slug: c.slug, count: map.get(c._id.toString()) ?? 0 }));
}

export async function getPublishedNewsBySlug(rawSlug: string) {
  if (isDemoMode()) {
    const slug = safeDecode(rawSlug).toLowerCase();
    const doc = getDemoPublicNews().find((n) => n.slug === slug);
    if (!doc) return null;
    const category = demoCategoryFor(doc.categoryId);
    return {
      id: doc.id,
      title: doc.title,
      slug: doc.slug,
      excerpt: doc.excerpt,
      content: doc.content,
      contentText: doc.contentText,
      contentFormat: doc.contentFormat as string,
      image: doc.image ?? null,
      publisher: doc.publisher,
      status: doc.status as string,
      isFeatured: doc.isFeatured,
      categoryId: doc.categoryId,
      publishedAt: doc.publishedAt ?? null,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      category: category ? { id: category.id, name: category.name, slug: category.slug } : null,
    };
  }
  await connectDB();
  const slug = safeDecode(rawSlug).toLowerCase();
  const doc = await News.findOne({ ...publicWhere(), slug }).lean<Record<string, unknown> | null>();
  if (!doc) return null;
  const category = await NewsCategory.findById(doc.categoryId).lean<LeanCategory | null>();
  return {
    id: String(doc._id),
    title: doc.title as string,
    slug: doc.slug as string,
    excerpt: doc.excerpt as string,
    content: doc.content as string,
    contentText: doc.contentText as string,
    contentFormat: doc.contentFormat as string,
    image: (doc.image as string | null) ?? null,
    publisher: doc.publisher as string,
    status: doc.status as string,
    isFeatured: doc.isFeatured as boolean,
    categoryId: String(doc.categoryId),
    publishedAt: (doc.publishedAt as Date | null) ?? null,
    createdAt: doc.createdAt as Date,
    updatedAt: doc.updatedAt as Date,
    category: category ? { id: category._id.toString(), name: category.name, slug: category.slug } : null,
  };
}

export async function getRelatedNews(newsId: string, categoryId: string, limit = 3): Promise<NewsListItem[]> {
  if (isDemoMode()) {
    const items = getDemoPublicNews().filter((n) => n.id !== newsId);
    const same = items.filter((n) => n.categoryId === categoryId);
    const rest = items.filter((n) => n.categoryId !== categoryId);
    return [...same, ...rest].slice(0, Math.max(limit, 0)).map(demoToListItem);
  }
  await connectDB();
  const same = await News.find({ ...publicWhere(), _id: { $ne: newsId }, categoryId })
    .sort({ publishedAt: -1 })
    .limit(limit)
    .select(listFields)
    .lean<LeanNews[]>();
  if (same.length >= limit) return mapList(same);
  const rest = await News.find({
    ...publicWhere(),
    _id: { $nin: [newsId, ...same.map((s) => s._id)] },
  })
    .sort({ publishedAt: -1 })
    .limit(limit - same.length)
    .select(listFields)
    .lean<LeanNews[]>();
  return mapList([...same, ...rest]);
}
