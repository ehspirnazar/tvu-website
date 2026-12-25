import "server-only";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { Event } from "@/models";
import type { ContentFormat } from "@/models/enums";
import { isDemoMode } from "@/lib/env";
import { publicEventWhere } from "@/lib/content/public-visibility";
import { normalizePersian } from "@/lib/utils/persian";
import { escapeRegExp } from "@/lib/utils/regex";
import { safeDecode } from "@/lib/utils/slug";
import { demoMatchesQuery, getDemoPublicEvents, type DemoEvent } from "@/lib/demo/fixtures";

export type EventListItem = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  image: string | null;
  startAt: Date;
  endAt: Date | null;
  location: string | null;
  publishedAt: Date | null;
};

export type EventDetail = EventListItem & {
  content: string;
  contentText: string;
  contentFormat: ContentFormat;
  createdAt: Date;
  updatedAt: Date;
};

type LeanEvent = {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  summary: string;
  image: string | null;
  startAt: Date;
  endAt: Date | null;
  location: string | null;
  publishedAt: Date | null;
  content?: string;
  contentText?: string;
  contentFormat?: ContentFormat;
  createdAt?: Date;
  updatedAt?: Date;
};

const listFields = "title slug summary image startAt endAt location publishedAt";

function toListItem(doc: LeanEvent): EventListItem {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    summary: doc.summary,
    image: doc.image ?? null,
    startAt: doc.startAt,
    endAt: doc.endAt ?? null,
    location: doc.location ?? null,
    publishedAt: doc.publishedAt ?? null,
  };
}

function demoToListItem(doc: DemoEvent): EventListItem {
  return {
    id: doc.id,
    title: doc.title,
    slug: doc.slug,
    summary: doc.summary,
    image: doc.image ?? null,
    startAt: doc.startAt,
    endAt: doc.endAt ?? null,
    location: doc.location ?? null,
    publishedAt: doc.publishedAt ?? null,
  };
}

/** فهرست رویدادهای عمومی منتشرشده به ترتیب تاریخ شروع. */
export async function listPublicEvents(params: {
  q?: string;
  page: number;
  pageSize: number;
}): Promise<{ total: number; items: EventListItem[] }> {
  if (isDemoMode()) {
    const q = params.q ? normalizePersian(params.q).trim().slice(0, 100) : "";
    let items = getDemoPublicEvents();
    if (q) items = items.filter((e) => demoMatchesQuery(q, [e.title, e.summary, e.contentText, e.location]));
    const start = (params.page - 1) * params.pageSize;
    return {
      total: items.length,
      items: items.slice(start, start + params.pageSize).map(demoToListItem),
    };
  }
  await connectDB();
  const q = params.q ? normalizePersian(params.q).trim().slice(0, 100) : "";
  const filter: Record<string, unknown> = { ...publicEventWhere() };
  if (q) {
    const rx = new RegExp(escapeRegExp(q), "i");
    filter.$and = [{ $or: [{ title: rx }, { summary: rx }, { contentText: rx }, { location: rx }] }];
  }
  const [total, docs] = await Promise.all([
    Event.countDocuments(filter),
    Event.find(filter)
      .sort({ startAt: 1 })
      .skip((params.page - 1) * params.pageSize)
      .limit(params.pageSize)
      .select(listFields)
      .lean<LeanEvent[]>(),
  ]);
  return { total, items: docs.map(toListItem) };
}

/** جزئیات رویداد بر اساس شناسه نشانی؛ فقط رویداد منتشرشده. */
export async function getPublicEventBySlug(rawSlug: string): Promise<EventDetail | null> {
  if (isDemoMode()) {
    const slug = safeDecode(rawSlug).toLowerCase();
    const doc = getDemoPublicEvents().find((e) => e.slug === slug);
    if (!doc) return null;
    return {
      ...demoToListItem(doc),
      content: doc.content,
      contentText: doc.contentText,
      contentFormat: doc.contentFormat,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
  await connectDB();
  const slug = safeDecode(rawSlug).toLowerCase();
  const doc = await Event.findOne({ ...publicEventWhere(), slug }).lean<LeanEvent | null>();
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
