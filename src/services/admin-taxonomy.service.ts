import "server-only";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { EducationCategory, QuickLink } from "@/models";
import type { EducationIcon, QuickLinkIcon } from "@/models/enums";
import { isObjectId } from "@/lib/utils/object-id";

type LeanCategory = {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  summary: string;
  description: string;
  skills: string[];
  icon: EducationIcon;
  image: string | null;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type LeanQuickLink = {
  _id: Types.ObjectId;
  title: string;
  description: string | null;
  href: string;
  host: string;
  icon: QuickLinkIcon;
  order: number;
  isActive: boolean;
  openInNewTab: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type AdminCategoryListItem = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  icon: EducationIcon;
  order: number;
  isActive: boolean;
  updatedAt: Date;
};

export type AdminCategoryDetail = AdminCategoryListItem & {
  description: string;
  skills: string[];
  image: string | null;
  createdAt: Date;
};

export type AdminQuickLinkListItem = {
  id: string;
  title: string;
  host: string;
  href: string;
  icon: QuickLinkIcon;
  order: number;
  isActive: boolean;
  openInNewTab: boolean;
  updatedAt: Date;
};

export type AdminQuickLinkDetail = AdminQuickLinkListItem & {
  description: string | null;
  createdAt: Date;
};

export async function listAdminCategories(): Promise<AdminCategoryListItem[]> {
  await connectDB();
  const docs = await EducationCategory.find()
    .sort({ order: 1, createdAt: 1 })
    .select("title slug summary icon order isActive updatedAt")
    .lean<LeanCategory[]>();
  return docs.map((d) => ({
    id: d._id.toString(),
    title: d.title,
    slug: d.slug,
    summary: d.summary,
    icon: d.icon,
    order: d.order,
    isActive: d.isActive,
    updatedAt: d.updatedAt,
  }));
}

export async function getAdminCategoryById(id: string): Promise<AdminCategoryDetail | null> {
  if (!isObjectId(id)) return null;
  await connectDB();
  const d = await EducationCategory.findById(id)
    .select("title slug summary description skills icon image order isActive createdAt updatedAt")
    .lean<LeanCategory | null>();
  if (!d) return null;
  return {
    id: d._id.toString(),
    title: d.title,
    slug: d.slug,
    summary: d.summary,
    description: d.description,
    skills: Array.isArray(d.skills) ? d.skills : [],
    icon: d.icon,
    image: d.image ?? null,
    order: d.order,
    isActive: d.isActive,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  };
}

export async function listAdminQuickLinks(): Promise<AdminQuickLinkListItem[]> {
  await connectDB();
  const docs = await QuickLink.find()
    .sort({ order: 1, createdAt: 1 })
    .select("title host href icon order isActive openInNewTab updatedAt")
    .lean<LeanQuickLink[]>();
  return docs.map((d) => ({
    id: d._id.toString(),
    title: d.title,
    host: d.host,
    href: d.href,
    icon: d.icon,
    order: d.order,
    isActive: d.isActive,
    openInNewTab: d.openInNewTab,
    updatedAt: d.updatedAt,
  }));
}

export async function getAdminQuickLinkById(id: string): Promise<AdminQuickLinkDetail | null> {
  if (!isObjectId(id)) return null;
  await connectDB();
  const d = await QuickLink.findById(id)
    .select("title description host href icon order isActive openInNewTab createdAt updatedAt")
    .lean<LeanQuickLink | null>();
  if (!d) return null;
  return {
    id: d._id.toString(),
    title: d.title,
    description: d.description ?? null,
    host: d.host,
    href: d.href,
    icon: d.icon,
    order: d.order,
    isActive: d.isActive,
    openInNewTab: d.openInNewTab,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  };
}
