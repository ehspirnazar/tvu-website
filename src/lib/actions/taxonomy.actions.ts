"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { EducationCategory, QuickLink } from "@/models";
import { assertAdmin, PasswordChangeRequiredError, UnauthorizedError } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import {
  educationCategorySchema,
  hostFromHref,
  parseSkills,
  quickLinkSchema,
} from "@/lib/validations/taxonomy";
import { type ActionResult, zodFieldErrors } from "@/lib/validations/common";
import { MutationNotAppliedError, runAuditedWrite } from "@/lib/audit";
import { getClientIp } from "@/lib/utils/ip";
import { isObjectId } from "@/lib/utils/object-id";
import { normalizePersian } from "@/lib/utils/persian";
import { isDuplicateKeyError } from "@/lib/db/errors";
import type { EducationIcon, QuickLinkIcon } from "@/models/enums";
import { isDemoMode } from "@/lib/env";
import { DemoReadOnlyError, demoReadOnlyResult } from "@/lib/demo/guard";

const DENY_CATEGORY = "شما اجازه مدیریت حوزه‌های آموزشی را ندارید.";
const DENY_QUICK_LINK = "شما اجازه مدیریت لینک‌های سریع را ندارید.";
const ERR_CATEGORY_SLUG: Record<string, string> = { slug: "این شناسه قبلاً استفاده شده است." };
const NOT_FOUND_CATEGORY = "حوزه آموزشی پیدا نشد یا قبلاً حذف شده است.";
const NOT_FOUND_QUICK_LINK = "لینک سریع پیدا نشد یا قبلاً حذف شده است.";

type CategoryDoc = {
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
};

type QuickLinkDoc = {
  _id: Types.ObjectId;
  title: string;
  description: string | null;
  href: string;
  host: string;
  icon: QuickLinkIcon;
  order: number;
  isActive: boolean;
  openInNewTab: boolean;
};

const CATEGORY_FIELDS = "title slug summary description skills icon image order isActive";
const QUICK_LINK_FIELDS = "title description href host icon order isActive openInNewTab";

async function guard<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  if (isDemoMode()) return demoReadOnlyResult();
  try {
    return await fn();
  } catch (e) {
    if (e instanceof DemoReadOnlyError) return demoReadOnlyResult();
    if (e instanceof UnauthorizedError) return { ok: false, message: "نشست شما منقضی شده است. دوباره وارد شوید." };
    if (e instanceof PasswordChangeRequiredError) return { ok: false, message: "ابتدا باید رمز عبور را تغییر دهید؛ به صفحه «پروفایل من» بروید." };
    if (e instanceof MutationNotAppliedError) return { ok: false, message: e.message };
    if (isDuplicateKeyError(e)) return { ok: false, fieldErrors: ERR_CATEGORY_SLUG };
    console.error("[taxonomy.action]", e);
    return { ok: false, message: "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کنید." };
  }
}

function cleanCategory(input: unknown) {
  const raw = (input ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof raw[k] === "string" ? normalizePersian(raw[k] as string) : raw[k]);
  return {
    title: str("title"),
    slug: str("slug"),
    summary: str("summary"),
    description: str("description"),
    skills: str("skills"),
    icon: raw.icon,
    image: str("image"),
    order: raw.order,
    isActive: raw.isActive === true,
  };
}

function cleanQuickLink(input: unknown) {
  const raw = (input ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof raw[k] === "string" ? normalizePersian(raw[k] as string) : raw[k]);
  return {
    title: str("title"),
    description: str("description"),
    href: str("href"),
    icon: raw.icon,
    order: raw.order,
    isActive: raw.isActive === true,
    openInNewTab: raw.openInNewTab === true,
  };
}

function categorySnapshot(d: CategoryDoc) {
  return {
    title: d.title,
    slug: d.slug,
    summary: d.summary,
    description: d.description,
    skills: Array.isArray(d.skills) ? d.skills : [],
    icon: d.icon,
    image: d.image ?? null,
    order: d.order,
    isActive: d.isActive,
  };
}

function quickLinkSnapshot(d: QuickLinkDoc) {
  return {
    title: d.title,
    description: d.description ?? null,
    href: d.href,
    host: d.host,
    icon: d.icon,
    order: d.order,
    isActive: d.isActive,
    openInNewTab: d.openInNewTab,
  };
}

function revalidateCategories() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/logs");
}

function revalidateQuickLinks() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/quick-links");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/logs");
}

/* ---------------------------------- حوزه‌های آموزشی ---------------------------------- */

export async function createCategoryAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!hasPermission(admin, "MANAGE_EDUCATION")) return { ok: false, message: DENY_CATEGORY };
    const parsed = educationCategorySchema.safeParse(cleanCategory(input));
    if (!parsed.success) {
      return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    }
    const d = parsed.data;
    await connectDB();
    if (await EducationCategory.exists({ slug: d.slug })) {
      return { ok: false, fieldErrors: ERR_CATEGORY_SLUG };
    }
    const ip = getClientIp(await headers());
    const fields = {
      title: d.title,
      slug: d.slug,
      summary: d.summary,
      description: d.description,
      skills: parseSkills(d.skills),
      icon: d.icon,
      image: d.image || null,
      order: d.order,
      isActive: d.isActive,
    };

    try {
      const outcome = await runAuditedWrite({
        actorId: admin.id,
        action: "CREATE",
        entityType: "EducationCategory",
        description: `ایجاد حوزه آموزشی «${d.title}»`,
        after: fields,
        ipAddress: ip,
        mutate: async ({ auditId, entityId }) => {
          const created = await EducationCategory.create({
            _id: entityId,
            ...fields,
            lastAuditId: auditId,
            appliedAuditIds: [auditId],
          });
          return created;
        },
      });
      revalidateCategories();
      return { ok: true, data: { id: outcome.data._id.toString() }, message: "حوزه آموزشی ایجاد شد." };
    } catch (e) {
      if (isDuplicateKeyError(e)) return { ok: false, fieldErrors: ERR_CATEGORY_SLUG };
      throw e;
    }
  });
}

export async function updateCategoryAction(id: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!hasPermission(admin, "MANAGE_EDUCATION")) return { ok: false, message: DENY_CATEGORY };
    if (!isObjectId(id)) return { ok: false, message: "شناسه حوزه آموزشی نامعتبر است." };
    const parsed = educationCategorySchema.safeParse(cleanCategory(input));
    if (!parsed.success) {
      return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    }
    const d = parsed.data;
    await connectDB();
    const existing = await EducationCategory.findById(id).select(CATEGORY_FIELDS).lean<CategoryDoc | null>();
    if (!existing) return { ok: false, message: NOT_FOUND_CATEGORY };

    const slugOwner = await EducationCategory.findOne({ slug: d.slug })
      .select("_id")
      .lean<{ _id: Types.ObjectId } | null>();
    if (slugOwner && slugOwner._id.toString() !== id) {
      return { ok: false, fieldErrors: ERR_CATEGORY_SLUG };
    }

    const ip = getClientIp(await headers());
    const fields = {
      title: d.title,
      slug: d.slug,
      summary: d.summary,
      description: d.description,
      skills: parseSkills(d.skills),
      icon: d.icon,
      image: d.image || null,
      order: d.order,
      isActive: d.isActive,
    };
    const before = categorySnapshot(existing);

    try {
      const outcome = await runAuditedWrite({
        actorId: admin.id,
        action: "UPDATE",
        entityType: "EducationCategory",
        entityId: id,
        description: `ویرایش حوزه آموزشی «${d.title}»`,
        before,
        after: fields,
        ipAddress: ip,
        mutate: async ({ auditId }) => {
          const updated = await EducationCategory.findOneAndUpdate(
            { _id: id },
            { $set: { ...fields, lastAuditId: auditId }, $push: { appliedAuditIds: auditId } },
            { returnDocument: "after", runValidators: true },
          ).lean<{ _id: Types.ObjectId } | null>();
          if (!updated) throw new MutationNotAppliedError();
          return updated;
        },
      });
      revalidateCategories();
      return { ok: true, data: { id: outcome.data._id.toString() }, message: "تغییرات ذخیره شد." };
    } catch (e) {
      if (isDuplicateKeyError(e)) return { ok: false, fieldErrors: ERR_CATEGORY_SLUG };
      throw e;
    }
  });
}

export async function setCategoryActiveAction(id: string, isActive: boolean): Promise<ActionResult> {
  return guard(async (): Promise<ActionResult> => {
    const admin = await assertAdmin();
    if (!hasPermission(admin, "MANAGE_EDUCATION")) return { ok: false, message: DENY_CATEGORY };
    if (!isObjectId(id)) return { ok: false, message: "شناسه حوزه آموزشی نامعتبر است." };
    if (typeof isActive !== "boolean") return { ok: false, message: "وضعیت درخواستی نامعتبر است." };
    await connectDB();
    const existing = await EducationCategory.findById(id).select(CATEGORY_FIELDS).lean<CategoryDoc | null>();
    if (!existing) return { ok: false, message: NOT_FOUND_CATEGORY };
    if (existing.isActive === isActive) {
      return { ok: true, message: isActive ? "حوزه آموزشی از قبل فعال است." : "حوزه آموزشی از قبل غیرفعال است." };
    }
    const ip = getClientIp(await headers());
    await runAuditedWrite({
      actorId: admin.id,
      action: "UPDATE",
      entityType: "EducationCategory",
      entityId: id,
      description: `تغییر وضعیت حوزه آموزشی «${existing.title}» به ${isActive ? "فعال" : "غیرفعال"}`,
      before: { isActive: existing.isActive },
      after: { isActive },
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const updated = await EducationCategory.findOneAndUpdate(
          { _id: id },
          { $set: { isActive, lastAuditId: auditId }, $push: { appliedAuditIds: auditId } },
          { returnDocument: "after", runValidators: true },
        ).lean<{ _id: Types.ObjectId } | null>();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });
    revalidateCategories();
    return { ok: true, message: isActive ? "حوزه آموزشی فعال شد." : "حوزه آموزشی غیرفعال شد." };
  });
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  return guard(async (): Promise<ActionResult> => {
    const admin = await assertAdmin();
    if (!hasPermission(admin, "MANAGE_EDUCATION")) return { ok: false, message: DENY_CATEGORY };
    if (!isObjectId(id)) return { ok: false, message: "شناسه حوزه آموزشی نامعتبر است." };
    await connectDB();
    const existing = await EducationCategory.findById(id).select(CATEGORY_FIELDS).lean<CategoryDoc | null>();
    if (!existing) return { ok: false, message: NOT_FOUND_CATEGORY };
    const ip = getClientIp(await headers());
    const before = categorySnapshot(existing);
    await runAuditedWrite({
      actorId: admin.id,
      action: "DELETE",
      entityType: "EducationCategory",
      entityId: id,
      description: `حذف حوزه آموزشی «${existing.title}»`,
      before,
      after: null,
      ipAddress: ip,
      mutate: async () => {
        const deleted = await EducationCategory.findByIdAndDelete(id).lean<{ _id: Types.ObjectId } | null>();
        if (!deleted) throw new MutationNotAppliedError();
        return deleted;
      },
    });
    revalidateCategories();
    return { ok: true, message: "حوزه آموزشی حذف شد." };
  });
}

/* ---------------------------------- لینک‌های سریع ---------------------------------- */

export async function createQuickLinkAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!hasPermission(admin, "MANAGE_QUICK_LINKS")) return { ok: false, message: DENY_QUICK_LINK };
    const parsed = quickLinkSchema.safeParse(cleanQuickLink(input));
    if (!parsed.success) {
      return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    }
    const d = parsed.data;
    await connectDB();
    const ip = getClientIp(await headers());
    const fields = {
      title: d.title,
      description: d.description || null,
      href: d.href,
      host: hostFromHref(d.href),
      icon: d.icon,
      order: d.order,
      isActive: d.isActive,
      openInNewTab: d.openInNewTab,
    };

    const outcome = await runAuditedWrite({
      actorId: admin.id,
      action: "CREATE",
      entityType: "QuickLink",
      description: `ایجاد لینک سریع «${d.title}»`,
      after: fields,
      ipAddress: ip,
      mutate: async ({ auditId, entityId }) => {
        const created = await QuickLink.create({
          _id: entityId,
          ...fields,
          lastAuditId: auditId,
          appliedAuditIds: [auditId],
        });
        return created;
      },
    });
    revalidateQuickLinks();
    return { ok: true, data: { id: outcome.data._id.toString() }, message: "لینک سریع ایجاد شد." };
  });
}

export async function updateQuickLinkAction(id: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!hasPermission(admin, "MANAGE_QUICK_LINKS")) return { ok: false, message: DENY_QUICK_LINK };
    if (!isObjectId(id)) return { ok: false, message: "شناسه لینک سریع نامعتبر است." };
    const parsed = quickLinkSchema.safeParse(cleanQuickLink(input));
    if (!parsed.success) {
      return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    }
    const d = parsed.data;
    await connectDB();
    const existing = await QuickLink.findById(id).select(QUICK_LINK_FIELDS).lean<QuickLinkDoc | null>();
    if (!existing) return { ok: false, message: NOT_FOUND_QUICK_LINK };
    const ip = getClientIp(await headers());
    const fields = {
      title: d.title,
      description: d.description || null,
      href: d.href,
      host: hostFromHref(d.href),
      icon: d.icon,
      order: d.order,
      isActive: d.isActive,
      openInNewTab: d.openInNewTab,
    };
    const before = quickLinkSnapshot(existing);

    const outcome = await runAuditedWrite({
      actorId: admin.id,
      action: "UPDATE",
      entityType: "QuickLink",
      entityId: id,
      description: `ویرایش لینک سریع «${d.title}»`,
      before,
      after: fields,
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const updated = await QuickLink.findOneAndUpdate(
          { _id: id },
          { $set: { ...fields, lastAuditId: auditId }, $push: { appliedAuditIds: auditId } },
          { returnDocument: "after", runValidators: true },
        ).lean<{ _id: Types.ObjectId } | null>();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });
    revalidateQuickLinks();
    return { ok: true, data: { id: outcome.data._id.toString() }, message: "تغییرات ذخیره شد." };
  });
}

export async function setQuickLinkActiveAction(id: string, isActive: boolean): Promise<ActionResult> {
  return guard(async (): Promise<ActionResult> => {
    const admin = await assertAdmin();
    if (!hasPermission(admin, "MANAGE_QUICK_LINKS")) return { ok: false, message: DENY_QUICK_LINK };
    if (!isObjectId(id)) return { ok: false, message: "شناسه لینک سریع نامعتبر است." };
    if (typeof isActive !== "boolean") return { ok: false, message: "وضعیت درخواستی نامعتبر است." };
    await connectDB();
    const existing = await QuickLink.findById(id).select(QUICK_LINK_FIELDS).lean<QuickLinkDoc | null>();
    if (!existing) return { ok: false, message: NOT_FOUND_QUICK_LINK };
    if (existing.isActive === isActive) {
      return { ok: true, message: isActive ? "لینک سریع از قبل فعال است." : "لینک سریع از قبل غیرفعال است." };
    }
    const ip = getClientIp(await headers());
    await runAuditedWrite({
      actorId: admin.id,
      action: "UPDATE",
      entityType: "QuickLink",
      entityId: id,
      description: `تغییر وضعیت لینک سریع «${existing.title}» به ${isActive ? "فعال" : "غیرفعال"}`,
      before: { isActive: existing.isActive },
      after: { isActive },
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const updated = await QuickLink.findOneAndUpdate(
          { _id: id },
          { $set: { isActive, lastAuditId: auditId }, $push: { appliedAuditIds: auditId } },
          { returnDocument: "after", runValidators: true },
        ).lean<{ _id: Types.ObjectId } | null>();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });
    revalidateQuickLinks();
    return { ok: true, message: isActive ? "لینک سریع فعال شد." : "لینک سریع غیرفعال شد." };
  });
}

export async function deleteQuickLinkAction(id: string): Promise<ActionResult> {
  return guard(async (): Promise<ActionResult> => {
    const admin = await assertAdmin();
    if (!hasPermission(admin, "MANAGE_QUICK_LINKS")) return { ok: false, message: DENY_QUICK_LINK };
    if (!isObjectId(id)) return { ok: false, message: "شناسه لینک سریع نامعتبر است." };
    await connectDB();
    const existing = await QuickLink.findById(id).select(QUICK_LINK_FIELDS).lean<QuickLinkDoc | null>();
    if (!existing) return { ok: false, message: NOT_FOUND_QUICK_LINK };
    const ip = getClientIp(await headers());
    const before = quickLinkSnapshot(existing);
    await runAuditedWrite({
      actorId: admin.id,
      action: "DELETE",
      entityType: "QuickLink",
      entityId: id,
      description: `حذف لینک سریع «${existing.title}»`,
      before,
      after: null,
      ipAddress: ip,
      mutate: async () => {
        const deleted = await QuickLink.findByIdAndDelete(id).lean<{ _id: Types.ObjectId } | null>();
        if (!deleted) throw new MutationNotAppliedError();
        return deleted;
      },
    });
    revalidateQuickLinks();
    return { ok: true, message: "لینک سریع حذف شد." };
  });
}
