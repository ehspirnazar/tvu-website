import "server-only";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { MediaAsset, SiteSettings } from "@/models";
import type { MediaMimeType } from "@/models/enums";
import type { AppearanceInput } from "@/lib/validations/appearance";
import {
  DEFAULT_SITE_NAME,
  SITE_PALETTES,
  type SitePalette,
} from "@/lib/content/appearance";

export const APPEARANCE_MEDIA_LIMIT = 200;

export type AppearanceMediaOption = {
  id: string;
  url: string;
  originalName: string;
  width: number | null;
  height: number | null;
  mimeType: MediaMimeType;
};

type LeanSettings = {
  siteName?: string;
  primaryPalette?: string;
  logoMediaId?: Types.ObjectId | null;
  heroImageMediaId?: Types.ObjectId | null;
  defaultNewsImageMediaId?: Types.ObjectId | null;
  sectionImages?: Partial<Record<"hero" | "news" | "fields" | "services", string | null>>;
  updatedAt?: Date;
};

type LeanMedia = {
  _id: Types.ObjectId;
  url: string;
  originalName: string;
  width: number | null;
  height: number | null;
  mimeType: MediaMimeType;
};

const MEDIA_OPTION_FIELDS = "url originalName width height mimeType";

function toOption(d: LeanMedia): AppearanceMediaOption {
  return {
    id: d._id.toString(),
    url: d.url,
    originalName: d.originalName,
    width: d.width ?? null,
    height: d.height ?? null,
    mimeType: d.mimeType,
  };
}

function normalizePalette(value: unknown): SitePalette {
  return typeof value === "string" && (SITE_PALETTES as readonly string[]).includes(value)
    ? (value as SitePalette)
    : "blueprint";
}

/** مقادیر فعلی فرم نمای سایت و گزینه‌های کتابخانه رسانه برای انتخاب تصاویر. */
export async function getAdminAppearance(): Promise<{
  values: AppearanceInput;
  mediaOptions: AppearanceMediaOption[];
  updatedAt: Date | null;
}> {
  await connectDB();
  const [settings, recentMedia] = await Promise.all([
    SiteSettings.findOne({ _id: "site" })
      .select("siteName primaryPalette logoMediaId heroImageMediaId defaultNewsImageMediaId sectionImages updatedAt")
      .lean<LeanSettings | null>(),
    MediaAsset.find({ deletedAt: null })
      .sort({ createdAt: -1, _id: -1 })
      .limit(APPEARANCE_MEDIA_LIMIT)
      .select(MEDIA_OPTION_FIELDS)
      .lean<LeanMedia[]>(),
  ]);

  const values: AppearanceInput = {
    siteName: settings?.siteName?.trim() || DEFAULT_SITE_NAME,
    primaryPalette: normalizePalette(settings?.primaryPalette),
    logoMediaId: settings?.logoMediaId ? settings.logoMediaId.toString() : "",
    heroImageMediaId: settings?.heroImageMediaId ? settings.heroImageMediaId.toString() : "",
    defaultNewsImageMediaId: settings?.defaultNewsImageMediaId ? settings.defaultNewsImageMediaId.toString() : "",
    sectionImages: {
      hero: settings?.sectionImages?.hero ?? "",
      news: settings?.sectionImages?.news ?? "",
      fields: settings?.sectionImages?.fields ?? "",
      services: settings?.sectionImages?.services ?? "",
    },
  };

  const seenIds = new Set(recentMedia.map((m) => m._id.toString()));
  const selectedIds = [values.logoMediaId, values.heroImageMediaId, values.defaultNewsImageMediaId].filter(Boolean);
  const selectedUrls = Object.values(values.sectionImages).filter(Boolean);
  const missingIds = selectedIds.filter((id) => !seenIds.has(id));

  const extraOr: Record<string, unknown>[] = [];
  if (missingIds.length > 0) extraOr.push({ _id: { $in: missingIds } });
  if (selectedUrls.length > 0) extraOr.push({ url: { $in: selectedUrls } });

  let extras: LeanMedia[] = [];
  if (extraOr.length > 0) {
    extras = await MediaAsset.find({ deletedAt: null, $or: extraOr })
      .sort({ createdAt: -1, _id: -1 })
      .select(MEDIA_OPTION_FIELDS)
      .lean<LeanMedia[]>();
  }

  const mediaOptions = [...extras, ...recentMedia]
    .filter((m, index, arr) => arr.findIndex((x) => x._id.toString() === m._id.toString()) === index)
    .map(toOption);

  return { values, mediaOptions, updatedAt: settings?.updatedAt ?? null };
}
