import "server-only";
import type { Model, Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { AdminUser, Announcement, Event } from "@/models";
import type { AnnouncementPriority, NewsStatus } from "@/models/enums";
import { CONTENT_KIND_META, type ContentKind } from "@/lib/content/kinds";
import { isObjectId } from "@/lib/utils/object-id";
import { normalizePersian } from "@/lib/utils/persian";
import { escapeRegExp } from "@/lib/utils/regex";

export const ADMIN_ENTRY_PAGE_SIZE = 10;

type EntryDoc = {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  summary: string;
  content: string;
  contentFormat?: "plain" | "html";
  image: string | null;
  status: NewsStatus;
  authorId: Types.ObjectId;
  updatedById: Types.ObjectId;
  submittedAt?: Date | null;
  reviewedById?: Types.ObjectId | null;
  reviewedAt?: Date | null;
  reviewNote?: string | null;
  publishedAt?: Date | null;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  priority?: AnnouncementPriority;
  isPinned?: boolean;
  expiresAt?: Date | null;
  startAt?: Date;
  endAt?: Date | null;
  location?: string | null;
};

/**
 * مدل‌های Announcement و Event فیلدهای مشترک زیادی دارند؛ این تبدیل صریح فقط برای
 * استفاده از یک سرویس مشترک است و فیلدهای اختصاصی هر نوع با همان نام در سند ذخیره می‌شوند.
 */
function entryModel(kind: ContentKind): Model<EntryDoc> {
  return (kind === "announcements" ? Announcement : Event) as unknown as Model<EntryDoc>;
}

const listFields =
  "title slug status updatedAt updatedById priority isPinned expiresAt startAt location";

export type AdminEntryListItem = {
  id: string;
  title: string;
  slug: string;
  status: NewsStatus;
  updatedAt: Date;
  updatedBy: { username: string };
  priority?: AnnouncementPriority;
  isPinned?: boolean;
  expiresAt?: Date | null;
  startAt?: Date;
  location?: string | null;
};

export type AdminEntryDetail = AdminEntryListItem & {
  summary: string;
  content: string;
  contentFormat: "plain" | "html";
  image: string | null;
  authorId: string;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  reviewNote: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  createdBy: { username: string };
  reviewedBy: { username: string };
  endAt?: Date | null;
};

async function usernamesFor(ids: Array<Types.ObjectId | null | undefined>): Promise<Map<string, string>> {
  const unique = Array.from(new Set(ids.filter((id): id is Types.ObjectId => !!id).map((id) => id.toString())));
  if (unique.length === 0) return new Map();
  const users = await AdminUser.find({ _id: { $in: unique } })
    .select("username")
    .lean<Array<{ _id: Types.ObjectId; username: string }>>();
  return new Map(users.map((u) => [u._id.toString(), u.username]));
}

export async function listAdminEntries(
  kind: ContentKind,
  params: { q?: string; status?: NewsStatus; page: number },
): Promise<{ items: AdminEntryListItem[]; total: number }> {
  await connectDB();
  const model = entryModel(kind);
  const q = params.q ? normalizePersian(params.q).trim().slice(0, 100) : "";
  const filter: Record<string, unknown> = {
    deletedAt: null,
    ...(params.status ? { status: params.status } : {}),
  };
  if (q) {
    const rx = new RegExp(escapeRegExp(q), "i");
    filter.$or = [{ title: rx }, { slug: rx }, { summary: rx }];
  }

  const [total, docs] = await Promise.all([
    model.countDocuments(filter),
    model
      .find(filter)
      .sort({ updatedAt: -1 })
      .skip((params.page - 1) * ADMIN_ENTRY_PAGE_SIZE)
      .limit(ADMIN_ENTRY_PAGE_SIZE)
      .select(listFields)
      .lean<EntryDoc[]>(),
  ]);

  const usernames = await usernamesFor(docs.map((d) => d.updatedById));
  return {
    total,
    items: docs.map((d) => ({
      id: d._id.toString(),
      title: d.title,
      slug: d.slug,
      status: d.status,
      updatedAt: d.updatedAt,
      updatedBy: { username: usernames.get(d.updatedById.toString()) ?? "" },
      ...(kind === "announcements"
        ? { priority: d.priority ?? "normal", isPinned: !!d.isPinned, expiresAt: d.expiresAt ?? null }
        : { startAt: d.startAt, location: d.location ?? null }),
    })),
  };
}

export async function getAdminEntryById(kind: ContentKind, id: string): Promise<AdminEntryDetail | null> {
  if (!isObjectId(id)) return null;
  await connectDB();
  const model = entryModel(kind);
  const doc = await model
    .findOne({ _id: id, deletedAt: null })
    .select(
      "title slug summary content contentFormat image status authorId updatedById submittedAt reviewedById reviewedAt reviewNote publishedAt createdAt updatedAt priority isPinned expiresAt startAt endAt location",
    )
    .lean<EntryDoc | null>();
  if (!doc) return null;

  const usernames = await usernamesFor([doc.authorId, doc.updatedById, doc.reviewedById]);
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    summary: doc.summary,
    content: doc.content,
    contentFormat: doc.contentFormat ?? "plain",
    image: doc.image ?? null,
    status: doc.status,
    authorId: doc.authorId.toString(),
    submittedAt: doc.submittedAt ?? null,
    reviewedAt: doc.reviewedAt ?? null,
    reviewNote: doc.reviewNote ?? null,
    publishedAt: doc.publishedAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    createdBy: { username: usernames.get(doc.authorId.toString()) ?? "" },
    updatedBy: { username: usernames.get(doc.updatedById.toString()) ?? "" },
    reviewedBy: { username: doc.reviewedById ? (usernames.get(doc.reviewedById.toString()) ?? "") : "" },
    ...(kind === "announcements"
      ? { priority: doc.priority ?? "normal", isPinned: !!doc.isPinned, expiresAt: doc.expiresAt ?? null }
      : { startAt: doc.startAt as Date, endAt: doc.endAt ?? null, location: doc.location ?? null }),
  };
}

export function entryKindLabel(kind: ContentKind): string {
  return CONTENT_KIND_META[kind].label;
}
