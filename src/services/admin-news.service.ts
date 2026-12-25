import "server-only";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { AdminUser, AuditLog, News, NewsCategory, type NewsStatus } from "@/models";
import { isObjectId } from "@/lib/utils/object-id";
import { normalizePersian } from "@/lib/utils/persian";
import { escapeRegExp } from "@/lib/utils/regex";
import { isDemoMode } from "@/lib/env";
import { DEMO_AUDIT_LOGS, DEMO_NEWS } from "@/lib/demo/fixtures";

export const ADMIN_PAGE_SIZE = 10;

type LeanNews = {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  contentFormat?: "plain" | "html";
  image: string | null;
  publisher: string;
  status: NewsStatus;
  isFeatured: boolean;
  categoryId: Types.ObjectId;
  authorId: Types.ObjectId;
  updatedById: Types.ObjectId;
  submittedAt?: Date | null;
  reviewedById?: Types.ObjectId | null;
  reviewedAt?: Date | null;
  reviewNote?: string | null;
  publishedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export async function listAdminNews(params: { q?: string; status?: NewsStatus; page: number }) {
  await connectDB();
  const q = params.q ? normalizePersian(params.q).trim().slice(0, 100) : "";
  const filter: Record<string, unknown> = {
    deletedAt: null,
    ...(params.status ? { status: params.status } : {}),
  };
  if (q) {
    const rx = new RegExp(escapeRegExp(q), "i");
    filter.$or = [{ title: rx }, { slug: rx }, { excerpt: rx }];
  }

  const [total, docs] = await Promise.all([
    News.countDocuments(filter),
    News.find(filter)
      .sort({ updatedAt: -1 })
      .skip((params.page - 1) * ADMIN_PAGE_SIZE)
      .limit(ADMIN_PAGE_SIZE)
      .select("title slug status isFeatured categoryId updatedById updatedAt")
      .lean<LeanNews[]>(),
  ]);

  const categoryIds = Array.from(new Set(docs.map((d) => d.categoryId.toString())));
  const userIds = Array.from(new Set(docs.map((d) => d.updatedById.toString())));
  const [categories, users] = await Promise.all([
    NewsCategory.find({ _id: { $in: categoryIds } }).select("name").lean<Array<{ _id: Types.ObjectId; name: string }>>(),
    AdminUser.find({ _id: { $in: userIds } }).select("username").lean<Array<{ _id: Types.ObjectId; username: string }>>(),
  ]);
  const catMap = new Map(categories.map((c) => [c._id.toString(), c.name]));
  const userMap = new Map(users.map((u) => [u._id.toString(), u.username]));

  const items = docs.map((n) => ({
    id: n._id.toString(),
    title: n.title,
    slug: n.slug,
    status: n.status,
    isFeatured: n.isFeatured,
    updatedAt: n.updatedAt,
    category: { name: catMap.get(n.categoryId.toString()) ?? "" },
    updatedBy: { username: userMap.get(n.updatedById.toString()) ?? "" },
  }));
  return { total, items };
}

export async function getAdminNewsById(id: string) {
  if (!isObjectId(id)) return null;
  await connectDB();
  const doc = await News.findOne({ _id: id, deletedAt: null }).lean<LeanNews | null>();
  if (!doc) return null;

  const [category, createdBy, updatedBy, reviewedBy] = await Promise.all([
    NewsCategory.findById(doc.categoryId).lean<{ _id: Types.ObjectId; name: string; slug: string } | null>(),
    AdminUser.findById(doc.authorId).select("username").lean<{ username: string } | null>(),
    AdminUser.findById(doc.updatedById).select("username").lean<{ username: string } | null>(),
    doc.reviewedById
      ? AdminUser.findById(doc.reviewedById).select("username").lean<{ username: string } | null>()
      : Promise.resolve(null),
  ]);

  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    excerpt: doc.excerpt,
    content: doc.content,
    contentFormat: doc.contentFormat ?? "plain",
    image: doc.image ?? null,
    publisher: doc.publisher,
    status: doc.status,
    isFeatured: doc.isFeatured,
    categoryId: doc.categoryId.toString(),
    authorId: doc.authorId.toString(),
    submittedAt: doc.submittedAt ?? null,
    reviewedAt: doc.reviewedAt ?? null,
    reviewNote: doc.reviewNote ?? null,
    publishedAt: doc.publishedAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    category,
    createdBy: { username: createdBy?.username ?? "" },
    updatedBy: { username: updatedBy?.username ?? "" },
    reviewedBy: { username: reviewedBy?.username ?? "" },
  };
}

export async function listCategories() {
  await connectDB();
  const cats = await NewsCategory.find().sort({ name: 1 }).select("name").lean<Array<{ _id: Types.ObjectId; name: string }>>();
  return cats.map((c) => ({ id: c._id.toString(), name: c.name }));
}

export async function getDashboardStats() {
  if (isDemoMode()) {
    const active = DEMO_NEWS.filter((n) => !n.deletedAt);
    return {
      total: active.length,
      published: active.filter((n) => n.status === "PUBLISHED").length,
      drafts: active.filter((n) => n.status === "DRAFT").length,
      featured: active.filter((n) => n.status === "PUBLISHED" && n.isFeatured).length,
      recentActivityCount: DEMO_AUDIT_LOGS.length,
      recentLogs: DEMO_AUDIT_LOGS.slice(0, 6).map((l) => ({
        id: l.id,
        action: l.action,
        entityType: l.entityType,
        description: l.description,
        createdAt: l.createdAt,
        actor: { username: l.actor.username },
      })),
    };
  }
  await connectDB();
  const base = { deletedAt: null };
  const since = new Date(Date.now() - 7 * 24 * 3600_000);
  const [total, published, drafts, featured, recentActivityCount, logDocs] = await Promise.all([
    News.countDocuments(base),
    News.countDocuments({ ...base, status: "PUBLISHED" }),
    News.countDocuments({ ...base, status: "DRAFT" }),
    News.countDocuments({ ...base, isFeatured: true, status: "PUBLISHED" }),
    AuditLog.countDocuments({ status: "COMMITTED", createdAt: { $gte: since } }),
    AuditLog.find({ status: "COMMITTED" })
      .sort({ createdAt: -1 })
      .limit(6)
      .select("action entityType description createdAt actorId")
      .lean<
        Array<{
          _id: Types.ObjectId;
          action: string;
          entityType: string;
          description: string;
          createdAt: Date;
          actorId: Types.ObjectId;
        }>
      >(),
  ]);

  const actorIds = Array.from(new Set(logDocs.map((l) => l.actorId.toString())));
  const actors = await AdminUser.find({ _id: { $in: actorIds } })
    .select("username")
    .lean<Array<{ _id: Types.ObjectId; username: string }>>();
  const actorMap = new Map(actors.map((u) => [u._id.toString(), u.username]));

  const recentLogs = logDocs.map((l) => ({
    id: l._id.toString(),
    action: l.action,
    entityType: l.entityType,
    description: l.description,
    createdAt: l.createdAt,
    actor: { username: actorMap.get(l.actorId.toString()) ?? "" },
  }));

  return { total, published, drafts, featured, recentActivityCount, recentLogs };
}
