import "server-only";
import { cache } from "react";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { MediaAsset, SiteSettings } from "@/models";
import { isDemoMode } from "@/lib/env";
import {
  DEFAULT_SITE_NAME,
  SITE_PALETTES,
  isSafePublicImageUrl,
  type SitePalette,
} from "@/lib/content/appearance";

export type PublicSiteSettings = {
  siteName: string;
  primaryPalette: SitePalette;
  logoUrl: string | null;
  heroImageUrl: string | null;
  defaultNewsImageUrl: string | null;
  sectionImages: {
    hero: string | null;
    news: string | null;
    fields: string | null;
    services: string | null;
  };
};

type LeanSettings = {
  siteName?: string;
  primaryPalette?: string;
  logoMediaId?: Types.ObjectId | null;
  heroImageMediaId?: Types.ObjectId | null;
  defaultNewsImageMediaId?: Types.ObjectId | null;
  sectionImages?: Partial<Record<"hero" | "news" | "fields" | "services", string | null>>;
};

function defaultSettings(): PublicSiteSettings {
  return {
    siteName: DEFAULT_SITE_NAME,
    primaryPalette: "blueprint",
    logoUrl: null,
    heroImageUrl: null,
    defaultNewsImageUrl: null,
    sectionImages: { hero: null, news: null, fields: null, services: null },
  };
}

function safeSectionImage(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= 500 && isSafePublicImageUrl(trimmed) ? trimmed : null;
}

/** تنظیمات نمای سایت برای صفحات عمومی؛ در حالت demo مقدارهای پیش‌فرض ثابت برگردانده می‌شود. */
export const getPublicSiteSettings = cache(async (): Promise<PublicSiteSettings> => {
  const fallback = defaultSettings();
  if (isDemoMode()) return fallback;

  await connectDB();
  const settings = await SiteSettings.findOne({ _id: "site" })
    .select("siteName primaryPalette logoMediaId heroImageMediaId defaultNewsImageMediaId sectionImages")
    .lean<LeanSettings | null>();
  if (!settings) return fallback;

  const mediaIds = [
    settings.logoMediaId,
    settings.heroImageMediaId,
    settings.defaultNewsImageMediaId,
  ].filter((id): id is Types.ObjectId => !!id);
  const media = mediaIds.length
    ? await MediaAsset.find({ _id: { $in: mediaIds }, deletedAt: null })
        .select("_id url")
        .lean<Array<{ _id: Types.ObjectId; url: string }>>()
    : [];
  const urlById = new Map(media.map((m) => [m._id.toString(), m.url]));
  const urlFor = (id: Types.ObjectId | null | undefined): string | null => {
    if (!id) return null;
    const url = urlById.get(id.toString());
    return url && isSafePublicImageUrl(url) ? url : null;
  };

  const siteName = settings.siteName?.trim();
  const palette = settings.primaryPalette;

  return {
    siteName: siteName && siteName.length <= 120 ? siteName : DEFAULT_SITE_NAME,
    primaryPalette:
      typeof palette === "string" && (SITE_PALETTES as readonly string[]).includes(palette)
        ? (palette as SitePalette)
        : "blueprint",
    logoUrl: urlFor(settings.logoMediaId),
    heroImageUrl: urlFor(settings.heroImageMediaId),
    defaultNewsImageUrl: urlFor(settings.defaultNewsImageMediaId),
    sectionImages: {
      hero: safeSectionImage(settings.sectionImages?.hero),
      news: safeSectionImage(settings.sectionImages?.news),
      fields: safeSectionImage(settings.sectionImages?.fields),
      services: safeSectionImage(settings.sectionImages?.services),
    },
  };
});
