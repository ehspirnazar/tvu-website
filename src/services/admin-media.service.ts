import "server-only";
import { Types, type Model } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import {
  AdminUser,
  Announcement,
  EducationCategory,
  Event,
  MediaAsset,
  News,
  SiteSettings,
} from "@/models";
import type { MediaMimeType } from "@/models/enums";
import { normalizePersian } from "@/lib/utils/persian";
import { escapeRegExp } from "@/lib/utils/regex";

export const MEDIA_PAGE_SIZE = 12;

export type MediaUsageItem = { key: string; label: string; count: number };
export type MediaUsage = { total: number; items: MediaUsageItem[] };

export type AdminMediaItem = {
  id: string;
  url: string;
  originalName: string;
  mimeType: MediaMimeType;
  size: number;
  width: number | null;
  height: number | null;
  createdAt: Date;
  uploadedBy: { username: string };
  usage: MediaUsage;
};

type MediaDoc = {
  _id: Types.ObjectId;
  url: string;
  originalName: string;
  mimeType: MediaMimeType;
  size: number;
  width: number | null;
  height: number | null;
  createdAt: Date;
  uploadedById: Types.ObjectId;
};

type ImageRefRow = { image?: string | null; imageMediaId?: Types.ObjectId | null };

type SettingsRow = {
  logoMediaId: Types.ObjectId | null;
  heroImageMediaId: Types.ObjectId | null;
  defaultNewsImageMediaId: Types.ObjectId | null;
  sectionImages?: {
    hero?: string | null;
    news?: string | null;
    fields?: string | null;
    services?: string | null;
  } | null;
};

/**
 * شمارش کاربرد هر رسانه در محتوا و تنظیمات. تصاویر محتوای حذف‌نرم‌شده در محاسبه نمی‌آیند
 * تا پس از حذف محتوا، رسانه قابل حذف شود. ارجاع با شناسه (imageMediaId/…MediaId) یا با
 * نشانی متنی (image/sectionImages) هر دو پوشش داده می‌شوند.
 */
async function buildUsageMap(items: Array<{ id: string; url: string }>): Promise<Map<string, MediaUsage>> {
  const result = new Map<string, MediaUsage>();
  for (const item of items) result.set(item.id, { total: 0, items: [] });
  if (items.length === 0) return result;

  const ids = items.map((i) => new Types.ObjectId(i.id));
  const urls = items.map((i) => i.url);
  const byId = new Map(items.map((i) => [i.id, i]));
  const byUrl = new Map(items.map((i) => [i.url, i]));

  const add = (assetId: string, key: string, label: string, count = 1) => {
    if (count <= 0) return;
    const usage = result.get(assetId);
    if (!usage) return;
    const existing = usage.items.find((x) => x.key === key);
    if (existing) existing.count += count;
    else usage.items.push({ key, label, count });
    usage.total += count;
  };

  const contentSources: Array<{
    model: unknown;
    key: string;
    label: string;
    softDelete: boolean;
  }> = [
    { model: News, key: "news", label: "خبر", softDelete: true },
    { model: Announcement, key: "announcements", label: "اطلاعیه", softDelete: true },
    { model: Event, key: "events", label: "رویداد", softDelete: true },
    { model: EducationCategory, key: "education-categories", label: "حوزه آموزشی", softDelete: false },
  ];

  for (const source of contentSources) {
    const filter: Record<string, unknown> = {
      $or: [{ imageMediaId: { $in: ids } }, { image: { $in: urls } }],
    };
    if (source.softDelete) filter.deletedAt = null;
    const rows = await (source.model as Model<ImageRefRow>).find(filter).select("imageMediaId image").lean<ImageRefRow[]>();
    for (const row of rows) {
      const mediaId = row.imageMediaId?.toString();
      if (mediaId && byId.has(mediaId)) {
        add(mediaId, source.key, source.label);
      } else if (row.image && byUrl.has(row.image)) {
        add(byUrl.get(row.image)!.id, source.key, source.label);
      }
    }
  }

  const avatarRows = await AdminUser.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { avatarMediaId: { $in: ids } } },
    { $group: { _id: "$avatarMediaId", count: { $sum: 1 } } },
  ]);
  for (const row of avatarRows) add(row._id.toString(), "avatars", "تصویر نمایه کاربر", row.count);

  const settingsDocs = await SiteSettings.find()
    .select("logoMediaId heroImageMediaId defaultNewsImageMediaId sectionImages")
    .lean<SettingsRow[]>();
  for (const s of settingsDocs) {
    const idFields: Array<{ id: Types.ObjectId | null; key: string; label: string }> = [
      { id: s.logoMediaId, key: "settings-logo", label: "لوگوی سایت" },
      { id: s.heroImageMediaId, key: "settings-hero", label: "تصویر هیرو سایت" },
      { id: s.defaultNewsImageMediaId, key: "settings-news-default", label: "تصویر پیش‌فرض خبر" },
    ];
    for (const f of idFields) {
      const assetId = f.id?.toString();
      if (assetId) add(assetId, f.key, f.label);
    }
    const sectionFields: Array<{ url: string | null | undefined; key: string; label: string }> = [
      { url: s.sectionImages?.hero, key: "settings-section-hero", label: "تصویر بخش هیرو" },
      { url: s.sectionImages?.news, key: "settings-section-news", label: "تصویر بخش اخبار" },
      { url: s.sectionImages?.fields, key: "settings-section-fields", label: "تصویر بخش حوزه‌ها" },
      { url: s.sectionImages?.services, key: "settings-section-services", label: "تصویر بخش خدمات" },
    ];
    for (const f of sectionFields) {
      if (!f.url) continue;
      const asset = byUrl.get(f.url);
      if (asset) add(asset.id, f.key, f.label);
    }
  }

  return result;
}

async function usernamesFor(ids: Types.ObjectId[]): Promise<Map<string, string>> {
  const unique = Array.from(new Set(ids.map((id) => id.toString())));
  if (unique.length === 0) return new Map();
  const users = await AdminUser.find({ _id: { $in: unique } })
    .select("username")
    .lean<Array<{ _id: Types.ObjectId; username: string }>>();
  return new Map(users.map((u) => [u._id.toString(), u.username]));
}

export async function listAdminMedia(params: {
  q?: string;
  mime?: MediaMimeType;
  page: number;
}): Promise<{ items: AdminMediaItem[]; total: number }> {
  await connectDB();
  const q = params.q ? normalizePersian(params.q).trim().slice(0, 100) : "";
  const filter: Record<string, unknown> = { deletedAt: null };
  if (q) filter.originalName = new RegExp(escapeRegExp(q), "i");
  if (params.mime) filter.mimeType = params.mime;

  const [total, docs] = await Promise.all([
    MediaAsset.countDocuments(filter),
    MediaAsset.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((params.page - 1) * MEDIA_PAGE_SIZE)
      .limit(MEDIA_PAGE_SIZE)
      .select("url originalName mimeType size width height createdAt uploadedById")
      .lean<MediaDoc[]>(),
  ]);

  const [usernames, usageMap] = await Promise.all([
    usernamesFor(docs.map((d) => d.uploadedById)),
    buildUsageMap(docs.map((d) => ({ id: d._id.toString(), url: d.url }))),
  ]);

  return {
    total,
    items: docs.map((d) => {
      const id = d._id.toString();
      return {
        id,
        url: d.url,
        originalName: d.originalName,
        mimeType: d.mimeType,
        size: d.size,
        width: d.width ?? null,
        height: d.height ?? null,
        createdAt: d.createdAt,
        uploadedBy: { username: usernames.get(d.uploadedById.toString()) ?? "—" },
        usage: usageMap.get(id) ?? { total: 0, items: [] },
      };
    }),
  };
}

/** کاربرد یک رسانه مشخص (برای محافظ حذف). قبل از فراخوانی، اتصال DB برقرار باشد. */
export async function getMediaUsage(id: string, url: string): Promise<MediaUsage> {
  const map = await buildUsageMap([{ id, url }]);
  return map.get(id) ?? { total: 0, items: [] };
}
