"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { News, NewsCategory } from "@/models";
import type { NewsStatus } from "@/models/enums";
import { assertAdmin, PasswordChangeRequiredError, UnauthorizedError, type CurrentAdmin } from "@/lib/auth/session";
import {
  canCreateContent,
  canDeleteContent,
  canEditContent,
  canPublishContent,
  canReviewContent,
} from "@/lib/auth/permissions";
import { newsSchema } from "@/lib/validations/news";
import { type ActionResult, zodFieldErrors } from "@/lib/validations/common";
import {
  MutationNotAppliedError,
  newsSnapshot,
  runAuditedWrite,
  type NewsSnapshotInput,
} from "@/lib/audit";
import { getClientIp } from "@/lib/utils/ip";
import { isObjectId } from "@/lib/utils/object-id";
import { normalizePersian } from "@/lib/utils/persian";
import { isDuplicateKeyError } from "@/lib/db/errors";
import { isDemoMode } from "@/lib/env";
import { DemoReadOnlyError, demoReadOnlyResult } from "@/lib/demo/guard";
import { isReviewDecision, nextStatusForReview } from "@/lib/news/workflow";
import { prepareStoredContent } from "@/lib/content/rich-text";
import { notifyNewsReviewed, notifyNewsSubmitted } from "@/services/notifications.service";

type ExistingNews = {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  contentText?: string;
  contentFormat?: "plain" | "html";
  image: string | null;
  publisher: string;
  status: NewsStatus;
  isFeatured: boolean;
  categoryId: Types.ObjectId;
  authorId: Types.ObjectId;
  publishedAt: Date | null;
  deletedAt: Date | null;
  submittedAt: Date | null;
  reviewedById: Types.ObjectId | null;
  reviewedAt: Date | null;
  reviewNote: string | null;
};

function revalidatePublic(slug?: string) {
  revalidatePath("/");
  revalidatePath("/news");
  if (slug) revalidatePath(`/news/${slug}`);
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/news");
  revalidatePath("/admin/logs");
}

function clean(input: unknown) {
  const raw = (input ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof raw[k] === "string" ? normalizePersian(raw[k] as string) : raw[k]);
  return {
    title: str("title"),
    slug: str("slug"),
    excerpt: str("excerpt"),
    content: str("content"),
    contentFormat: raw.contentFormat,
    image: str("image"),
    publisher: str("publisher"),
    categoryId: raw.categoryId,
    status: raw.status,
    isFeatured: raw.isFeatured === true,
  };
}

const ERR_SLUG: Record<string, string> = { slug: "این شناسه قبلاً استفاده شده است." };
const ERR_CATEGORY: Record<string, string> = { categoryId: "دسته‌بندی انتخاب‌شده وجود ندارد." };
const DENY_CREATE = "شما اجازه ایجاد خبر ندارید.";
const DENY_EDIT = "شما اجازه ویرایش این خبر را ندارید.";
const DENY_DELETE = "شما اجازه حذف این خبر را ندارید.";
const DENY_PUBLISH = "نویسنده نمی‌تواند خبر را مستقیماً منتشر کند؛ ابتدا آن را برای بررسی ارسال کنید.";
const ERR_PUBLISH: Record<string, string> = { status: DENY_PUBLISH };

async function guard<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  if (isDemoMode()) return demoReadOnlyResult();
  try {
    return await fn();
  } catch (e) {
    if (e instanceof DemoReadOnlyError) return demoReadOnlyResult();
    if (e instanceof UnauthorizedError) return { ok: false, message: "نشست شما منقضی شده است. دوباره وارد شوید." };
    if (e instanceof PasswordChangeRequiredError) return { ok: false, message: "ابتدا باید رمز عبور را تغییر دهید؛ به صفحه «پروفایل من» بروید." };
    if (e instanceof MutationNotAppliedError) return { ok: false, message: e.message };
    if (isDuplicateKeyError(e)) return { ok: false, fieldErrors: ERR_SLUG };
    console.error("[news.action]", e);
    return { ok: false, message: "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کنید." };
  }
}

export async function createNewsAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!canCreateContent(admin, "NEWS")) return { ok: false, message: DENY_CREATE };
    const parsed = newsSchema.safeParse(clean(input));
    if (!parsed.success) return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    const data = parsed.data;
    if (data.status === "PUBLISHED" && !canPublishContent(admin, "NEWS")) {
      return { ok: false, fieldErrors: ERR_PUBLISH };
    }
    const prepared = prepareStoredContent(data.contentFormat, data.content);
    await connectDB();
    const ip = getClientIp(await headers());

    if (await News.exists({ slug: data.slug })) {
      return { ok: false, fieldErrors: ERR_SLUG };
    }
    if (!(await NewsCategory.exists({ _id: data.categoryId }))) {
      return { ok: false, fieldErrors: ERR_CATEGORY };
    }

    const now = new Date();
    const publishedAt = data.status === "PUBLISHED" ? now : null;
    const snapshotInput: NewsSnapshotInput = {
      title: data.title,
      slug: data.slug,
      excerpt: data.excerpt,
      content: prepared.content,
      image: data.image || null,
      publisher: data.publisher,
      status: data.status,
      isFeatured: data.isFeatured,
      categoryId: data.categoryId,
      publishedAt,
      deletedAt: null,
    };

    try {
      const outcome = await runAuditedWrite({
        actorId: admin.id,
        action: "CREATE",
        entityType: "News",
        description: `ایجاد خبر «${data.title}»`,
        after: newsSnapshot(snapshotInput),
        ipAddress: ip,
        mutate: async ({ auditId, entityId }) => {
          const created = await News.create({
            _id: entityId,
            ...snapshotInput,
            contentText: prepared.contentText,
            contentFormat: prepared.contentFormat,
            categoryId: new Types.ObjectId(data.categoryId),
            authorId: new Types.ObjectId(admin.id),
            updatedById: new Types.ObjectId(admin.id),
            lastAuditId: auditId,
            appliedAuditIds: [auditId],
          });
          return created;
        },
      });
      revalidatePublic(data.slug);
      return { ok: true, data: { id: outcome.data._id.toString() }, message: "خبر با موفقیت ایجاد شد." };
    } catch (e) {
      if (isDuplicateKeyError(e)) {
        return { ok: false, fieldErrors: ERR_SLUG };
      }
      throw e;
    }
  });
}

export async function updateNewsAction(id: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin: CurrentAdmin = await assertAdmin();
    if (!isObjectId(id)) return { ok: false, message: "شناسه خبر نامعتبر است." };
    const parsed = newsSchema.safeParse(clean(input));
    if (!parsed.success) return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    const data = parsed.data;
    const prepared = prepareStoredContent(data.contentFormat, data.content);
    await connectDB();
    const ip = getClientIp(await headers());

    const existing = await News.findOne({ _id: id, deletedAt: null }).lean<ExistingNews | null>();
    if (!existing) return { ok: false, message: "این خبر پیدا نشد یا حذف شده است." };

    if (!canEditContent(admin, "NEWS", { authorId: existing.authorId.toString() })) {
      return { ok: false, message: DENY_EDIT };
    }
    if (data.status === "PUBLISHED" && !canPublishContent(admin, "NEWS")) {
      return { ok: false, fieldErrors: ERR_PUBLISH };
    }
    if (data.status === "PUBLISHED" && existing.status !== "PUBLISHED" && !canPublishContent(admin, "NEWS")) {
      return { ok: false, fieldErrors: ERR_PUBLISH };
    }

    const slugOwner = await News.findOne({ slug: data.slug }).select("_id").lean<{ _id: Types.ObjectId } | null>();
    if (slugOwner && slugOwner._id.toString() !== id) {
      return { ok: false, fieldErrors: ERR_SLUG };
    }
    if (!(await NewsCategory.exists({ _id: data.categoryId }))) {
      return { ok: false, fieldErrors: ERR_CATEGORY };
    }

    const now = new Date();
    // رفتار نسخه قبل حفظ می‌شود: تاریخ انتشار قبلی هنگام ویرایش حفظ می‌شود.
    const nextPublishedAt = data.status === "PUBLISHED" ? (existing.publishedAt ?? now) : existing.publishedAt;
    const before = newsSnapshot({
      title: existing.title,
      slug: existing.slug,
      excerpt: existing.excerpt,
      content: existing.content,
      image: existing.image,
      publisher: existing.publisher,
      status: existing.status,
      isFeatured: existing.isFeatured,
      categoryId: existing.categoryId,
      publishedAt: existing.publishedAt,
      deletedAt: existing.deletedAt,
    });
    const after = newsSnapshot({
      title: data.title,
      slug: data.slug,
      excerpt: data.excerpt,
      content: prepared.content,
      image: data.image || null,
      publisher: data.publisher,
      status: data.status,
      isFeatured: data.isFeatured,
      categoryId: data.categoryId,
      publishedAt: nextPublishedAt,
      deletedAt: existing.deletedAt,
    });

    try {
      const outcome = await runAuditedWrite({
        actorId: admin.id,
        action: "UPDATE",
        entityType: "News",
        entityId: id,
        description: `ویرایش خبر «${data.title}»`,
        before,
        after,
        ipAddress: ip,
        mutate: async ({ auditId }) => {
          const updated = await News.findOneAndUpdate(
            { _id: id, deletedAt: null },
            {
              $set: {
                title: data.title,
                slug: data.slug,
                excerpt: data.excerpt,
                content: prepared.content,
                contentText: prepared.contentText,
                contentFormat: prepared.contentFormat,
                image: data.image || null,
                publisher: data.publisher,
                categoryId: new Types.ObjectId(data.categoryId),
                status: data.status,
                isFeatured: data.isFeatured,
                publishedAt: nextPublishedAt,
                updatedById: new Types.ObjectId(admin.id),
                lastAuditId: auditId,
              },
              $push: { appliedAuditIds: auditId },
            },
            { returnDocument: "after", runValidators: true },
          ).lean<{ _id: Types.ObjectId } | null>();
          if (!updated) throw new MutationNotAppliedError();
          return updated;
        },
      });
      revalidatePublic(existing.slug);
      revalidatePublic(data.slug);
      return { ok: true, data: { id: outcome.data._id.toString() }, message: "تغییرات ذخیره شد." };
    } catch (e) {
      if (isDuplicateKeyError(e)) {
        return { ok: false, fieldErrors: ERR_SLUG };
      }
      throw e;
    }
  });
}

export async function deleteNewsAction(id: string): Promise<ActionResult> {
  return guard(async (): Promise<ActionResult> => {
    const admin = await assertAdmin();
    if (!isObjectId(id)) return { ok: false, message: "شناسه خبر نامعتبر است." };
    await connectDB();
    const ip = getClientIp(await headers());

    const existing = await News.findOne({ _id: id, deletedAt: null }).lean<ExistingNews | null>();
    if (!existing) return { ok: false, message: "این خبر پیدا نشد یا قبلاً حذف شده است." };
    if (!canDeleteContent(admin, "NEWS", { authorId: existing.authorId.toString() })) {
      return { ok: false, message: DENY_DELETE };
    }

    const now = new Date();
    const before = newsSnapshot({
      title: existing.title,
      slug: existing.slug,
      excerpt: existing.excerpt,
      content: existing.content,
      image: existing.image,
      publisher: existing.publisher,
      status: existing.status,
      isFeatured: existing.isFeatured,
      categoryId: existing.categoryId,
      publishedAt: existing.publishedAt,
      deletedAt: existing.deletedAt,
    });
    const after = newsSnapshot({
      title: existing.title,
      slug: existing.slug,
      excerpt: existing.excerpt,
      content: existing.content,
      image: existing.image,
      publisher: existing.publisher,
      status: existing.status,
      isFeatured: false,
      categoryId: existing.categoryId,
      publishedAt: existing.publishedAt,
      deletedAt: now,
    });

    await runAuditedWrite({
      actorId: admin.id,
      action: "DELETE",
      entityType: "News",
      entityId: id,
      description: `حذف (نرم) خبر «${existing.title}»`,
      before,
      after,
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const deleted = await News.findOneAndUpdate(
          { _id: id, deletedAt: null },
          {
            $set: { deletedAt: now, isFeatured: false, updatedById: new Types.ObjectId(admin.id), lastAuditId: auditId },
            $push: { appliedAuditIds: auditId },
          },
          { returnDocument: "after", runValidators: true },
        ).lean<{ _id: Types.ObjectId } | null>();
        if (!deleted) throw new MutationNotAppliedError("این خبر قبلاً حذف شده است.");
        return deleted;
      },
    });
    revalidatePublic(existing.slug);
    return { ok: true, message: "خبر حذف شد." };
  });
}

/** ارسال خبر پیش‌نویس یا ردشده به صف بررسی؛ فقط نویسنده مالک یا مدیر ارشد. */
export async function submitNewsForReviewAction(id: string): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!isObjectId(id)) return { ok: false, message: "شناسه خبر نامعتبر است." };
    await connectDB();
    const existing = await News.findOne({ _id: id, deletedAt: null }).lean<ExistingNews | null>();
    if (!existing) return { ok: false, message: "این خبر پیدا نشد یا حذف شده است." };
    const isOwner = existing.authorId.toString() === admin.id;
    if (!isOwner && admin.role !== "SUPER_ADMIN") return { ok: false, message: "فقط نویسنده خبر می‌تواند آن را برای بررسی ارسال کند." };
    if (existing.status !== "DRAFT" && existing.status !== "REJECTED") {
      return { ok: false, message: "فقط خبر پیش‌نویس یا ردشده قابل ارسال برای بررسی است." };
    }
    const ip = getClientIp(await headers());
    const now = new Date();
    const after = {
      title: existing.title,
      slug: existing.slug,
      status: "PENDING_REVIEW",
      submittedAt: now.toISOString(),
      deletedAt: null,
    };
    await runAuditedWrite({
      actorId: admin.id,
      action: "SUBMIT_REVIEW",
      entityType: "News",
      entityId: id,
      description: `ارسال خبر «${existing.title}» برای بررسی`,
      before: { title: existing.title, slug: existing.slug, status: existing.status },
      after,
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const updated = await News.findOneAndUpdate(
          { _id: id, deletedAt: null, status: existing.status },
          {
            $set: {
              status: "PENDING_REVIEW",
              submittedAt: now,
              reviewedById: null,
              reviewedAt: null,
              reviewNote: null,
              updatedById: new Types.ObjectId(admin.id),
              lastAuditId: auditId,
            },
            $push: { appliedAuditIds: auditId },
          },
          { returnDocument: "after", runValidators: true },
        ).lean<{ _id: Types.ObjectId } | null>();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });
    await notifyNewsSubmitted({
      actorId: admin.id,
      actorUsername: admin.username,
      newsId: id,
      title: existing.title,
    });
    revalidatePath("/admin/news");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/logs");
    return { ok: true, data: { id }, message: "خبر برای بررسی ارسال شد." };
  });
}

/** تأیید/انتشار، رد یا درخواست اصلاح محتوای در انتظار بررسی توسط بررسی‌کننده. */
export async function reviewNewsAction(
  id: string,
  decision: string,
  note?: string,
): Promise<ActionResult<{ id: string; status: NewsStatus }>> {
  return guard<{ id: string; status: NewsStatus }>(async () => {
    const admin = await assertAdmin();
    if (!isObjectId(id)) return { ok: false, message: "شناسه خبر نامعتبر است." };
    if (!isReviewDecision(decision)) return { ok: false, message: "تصمیم بررسی نامعتبر است." };
    if (!canReviewContent(admin, "NEWS")) return { ok: false, message: "شما اجازه بررسی خبر را ندارید." };
    const reviewNote = typeof note === "string" ? normalizePersian(note).trim().slice(0, 1000) : "";
    if (decision !== "APPROVE" && reviewNote.length < 3) {
      return {
        ok: false,
        message: decision === "REJECT" ? "دلیل رد خبر را بنویسید." : "دلیل درخواست اصلاح را بنویسید.",
      };
    }
    await connectDB();
    const existing = await News.findOne({ _id: id, deletedAt: null }).lean<ExistingNews | null>();
    if (!existing) return { ok: false, message: "این خبر پیدا نشد یا حذف شده است." };
    if (existing.status !== "PENDING_REVIEW") {
      return { ok: false, message: "فقط خبر در انتظار بررسی قابل تأیید، رد یا درخواست اصلاح است." };
    }
    const nextStatus = nextStatusForReview(decision);
    const action = decision === "APPROVE" ? "APPROVE" : decision === "REJECT" ? "REJECT" : "REQUEST_CHANGES";
    const description =
      decision === "APPROVE"
        ? `تأیید و انتشار خبر «${existing.title}»`
        : decision === "REJECT"
          ? `رد خبر «${existing.title}»`
          : `درخواست اصلاح خبر «${existing.title}»`;
    const ip = getClientIp(await headers());
    const now = new Date();
    const publishedAt =
      nextStatus === "PUBLISHED" ? (existing.publishedAt ?? now) : nextStatus === "REJECTED" ? null : existing.publishedAt;

    await runAuditedWrite({
      actorId: admin.id,
      action,
      entityType: "News",
      entityId: id,
      description,
      before: { title: existing.title, status: existing.status, reviewNote: existing.reviewNote },
      after: { title: existing.title, status: nextStatus, reviewNote: reviewNote || null, publishedAt: publishedAt?.toISOString() ?? null },
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const updated = await News.findOneAndUpdate(
          { _id: id, deletedAt: null, status: "PENDING_REVIEW" },
          {
            $set: {
              status: nextStatus,
              publishedAt,
              reviewedById: new Types.ObjectId(admin.id),
              reviewedAt: now,
              reviewNote: reviewNote || null,
              updatedById: new Types.ObjectId(admin.id),
              lastAuditId: auditId,
            },
            $push: { appliedAuditIds: auditId },
          },
          { returnDocument: "after", runValidators: true },
        ).lean<{ _id: Types.ObjectId } | null>();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });
    await notifyNewsReviewed({
      actorId: admin.id,
      actorUsername: admin.username,
      newsId: id,
      title: existing.title,
      authorId: existing.authorId.toString(),
      decision,
      note: reviewNote || undefined,
    });
    revalidatePublic(existing.slug);
    revalidatePath("/admin/notifications");
    return { ok: true, data: { id, status: nextStatus }, message: "بررسی خبر ثبت شد." };
  });
}
