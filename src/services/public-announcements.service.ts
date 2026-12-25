import "server-only";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { Announcement } from "@/models";
import type { AnnouncementPriority, ContentFormat } from "@/models/enums";
import { isDemoMode } from "@/lib/env";
import { publicAnnouncementWhere } from "@/lib/content/public-visibility";
import { normalizePersian } from "@/lib/utils/persian";
import { escapeRegExp } from "@/lib/utils/regex";
import { safeDecode } from "@/lib/utils/slug";

export type AnnouncementListItem = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  image: string | null;
  priority: AnnouncementPriority;
  isPinned: boolean;
  publishedAt: Date | null;
  expiresAt: Date | null;
};

export type AnnouncementDetail = AnnouncementListItem & {
  content: string;
  contentText: string;
  contentFormat: ContentFormat;
  createdAt: Date;
  updatedAt: Date;
};

type LeanAnnouncement = {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  summary: string;
  image: string | null;
  priority?: AnnouncementPriority;
  isPinned?: boolean;
  publishedAt: Date | null;
  expiresAt: Date | null;
  content?: string;
  contentText?: string;
  contentFormat?: ContentFormat;
  createdAt?: Date;
  updatedAt?: Date;
};

const listFields = "title slug summary image priority isPinned publishedAt expiresAt";

function toListItem(doc: LeanAnnouncement): AnnouncementListItem {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    summary: doc.summary,
    image: doc.image ?? null,
    priority: doc.priority ?? "normal",
    isPinned: !!doc.isPinned,
    publishedAt: doc.publishedAt ?? null,
    expiresAt: doc.expiresAt ?? null,
  };
}

/** فهرست اطلاعیه‌های عمومی منتشرشده و منقضی‌نشده؛ سنجاق‌شده‌ها اول و سپس تازه‌ترین. */
export async function listPublicAnnouncements(params: {
  q?: string;
  page: number;
  pageSize: number;
}): Promise<{ total: number; items: AnnouncementListItem[] }> {
  if (isDemoMode()) return { total: 0, items: [] };
  await connectDB();
  const q = params.q ? normalizePersian(params.q).trim().slice(0, 100) : "";
  const filter: Record<string, unknown> = { ...publicAnnouncementWhere() };
  if (q) {
    const rx = new RegExp(escapeRegExp(q), "i");
    filter.$and = [{ $or: [{ title: rx }, { summary: rx }, { contentText: rx }] }];
  }
  const [total, docs] = await Promise.all([
    Announcement.countDocuments(filter),
    Announcement.find(filter)
      .sort({ isPinned: -1, publishedAt: -1 })
      .skip((params.page - 1) * params.pageSize)
      .limit(params.pageSize)
      .select(listFields)
      .lean<LeanAnnouncement[]>(),
  ]);
  return { total, items: docs.map(toListItem) };
}

/** جزئیات اطلاعیه بر اساس شناسه نشانی؛ اطلاعیه منقضی‌شده یا پیش‌نویس پیدا نمی‌شود. */
export async function getPublicAnnouncementBySlug(rawSlug: string): Promise<AnnouncementDetail | null> {
  if (isDemoMode()) return null;
  await connectDB();
  const slug = safeDecode(rawSlug).toLowerCase();
  const doc = await Announcement.findOne({ ...publicAnnouncementWhere(), slug }).lean<LeanAnnouncement | null>();
  if (!doc) return null;
  return {
    ...toListItem(doc),
    content: doc.content ?? "",
    contentText: doc.contentText ?? "",
    contentFormat: doc.contentFormat ?? "plain",
    createdAt: doc.createdAt ?? new Date(0),
    updatedAt: doc.updatedAt ?? new Date(0),
  };
}
