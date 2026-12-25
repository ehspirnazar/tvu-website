import "server-only";
import { cache } from "react";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { EducationCategory, QuickLink } from "@/models";
import type { EducationIcon, QuickLinkIcon } from "@/models/enums";
import type { PublicField, PublicServiceLink } from "@/lib/content/public-types";
import { isDemoMode } from "@/lib/env";
import { FIELDS } from "@/content/fields";
import { SERVICES } from "@/content/site";
import { safeDecode } from "@/lib/utils/slug";

export type { PublicField, PublicServiceLink };

type LeanField = {
  _id: Types.ObjectId;
  slug: string;
  title: string;
  summary: string;
  description: string;
  skills: string[];
  icon: EducationIcon;
  image: string | null;
};

type LeanService = {
  _id: Types.ObjectId;
  title: string;
  description: string | null;
  href: string;
  host: string;
  icon: QuickLinkIcon;
  openInNewTab: boolean;
};

/** حوزه‌های آموزشی فعال به ترتیب نمایش؛ در حالت demo از داده‌های نمونه ثابت استفاده می‌شود. */
export const getPublicFields = cache(async (): Promise<PublicField[]> => {
  if (isDemoMode()) {
    return FIELDS.map((f) => ({ ...f, id: f.slug, image: null }));
  }
  await connectDB();
  const docs = await EducationCategory.find({ isActive: true })
    .sort({ order: 1, createdAt: 1 })
    .select("slug title summary description skills icon image")
    .lean<LeanField[]>();
  return docs.map((d) => ({
    id: d._id.toString(),
    slug: d.slug,
    title: d.title,
    summary: d.summary,
    description: d.description,
    skills: Array.isArray(d.skills) ? d.skills : [],
    icon: d.icon,
    image: d.image ?? null,
  }));
});

export const getPublicFieldBySlug = cache(async (slug: string): Promise<PublicField | null> => {
  const decoded = safeDecode(slug);
  if (isDemoMode()) {
    const f = FIELDS.find((x) => x.slug === decoded);
    return f ? { ...f, id: f.slug, image: null } : null;
  }
  await connectDB();
  const d = await EducationCategory.findOne({ slug: decoded, isActive: true })
    .select("slug title summary description skills icon image")
    .lean<LeanField | null>();
  if (!d) return null;
  return {
    id: d._id.toString(),
    slug: d.slug,
    title: d.title,
    summary: d.summary,
    description: d.description,
    skills: Array.isArray(d.skills) ? d.skills : [],
    icon: d.icon,
    image: d.image ?? null,
  };
});

/** لینک‌های سریع فعال به ترتیب نمایش؛ در حالت demo از داده‌های نمونه ثابت استفاده می‌شود. */
export const getPublicServices = cache(async (): Promise<PublicServiceLink[]> => {
  if (isDemoMode()) {
    return SERVICES.map((s) => ({ ...s, openInNewTab: true }));
  }
  await connectDB();
  const docs = await QuickLink.find({ isActive: true })
    .sort({ order: 1, createdAt: 1 })
    .select("title description href host icon openInNewTab")
    .lean<LeanService[]>();
  return docs.map((d) => ({
    id: d._id.toString(),
    title: d.title,
    description: d.description ?? "",
    href: d.href,
    host: d.host,
    icon: d.icon,
    openInNewTab: d.openInNewTab,
  }));
});
