"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Types, type Model } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { Announcement, Event } from "@/models";
import type { AnnouncementPriority, ContentFormat, NewsStatus } from "@/models/enums";
import { assertAdmin, PasswordChangeRequiredError, UnauthorizedError } from "@/lib/auth/session";
import {
  canCreateContent,
  canDeleteContent,
  canEditContent,
  canPublishContent,
  canReviewContent,
} from "@/lib/auth/permissions";
import { announcementSchema, eventSchema } from "@/lib/validations/content";
import { type ActionResult, zodFieldErrors } from "@/lib/validations/common";
import { MutationNotAppliedError, runAuditedWrite } from "@/lib/audit";
import { getClientIp } from "@/lib/utils/ip";
import { isObjectId } from "@/lib/utils/object-id";
import { normalizePersian } from "@/lib/utils/persian";
import { isDuplicateKeyError } from "@/lib/db/errors";
import { isReviewDecision, nextStatusForReview } from "@/lib/news/workflow";
import { CONTENT_KIND_META, isContentKind, type ContentKind } from "@/lib/content/kinds";
import { prepareStoredContent } from "@/lib/content/rich-text";
import { notifyContentReviewed, notifyContentSubmitted } from "@/services/notifications.service";
import { isDemoMode } from "@/lib/env";
import { DemoReadOnlyError, demoReadOnlyResult } from "@/lib/demo/guard";

type EntryDoc = {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  summary: string;
  content: string;
  contentText?: string;
  contentFormat?: "plain" | "html";
  image: string | null;
  status: NewsStatus;
  authorId: Types.ObjectId;
  updatedById: Types.ObjectId;
  publishedAt: Date | null;
  deletedAt: Date | null;
  lastAuditId?: Types.ObjectId | null;
  appliedAuditIds?: Types.ObjectId[];
  submittedAt?: Date | null;
  reviewedById?: Types.ObjectId | null;
  reviewedAt?: Date | null;
  reviewNote?: string | null;
  priority?: AnnouncementPriority;
  isPinned?: boolean;
  expiresAt?: Date | null;
  startAt?: Date;
  endAt?: Date | null;
  location?: string | null;
};

/** مدل‌های Announcement و Event فیلدهای مشترک دارند؛ این تبدیل صریح برای مسیر مشترک CRUD است. */
function entryModel(kind: ContentKind): Model<EntryDoc> {
  return (kind === "announcements" ? Announcement : Event) as unknown as Model<EntryDoc>;
}

function revalidateEntries(kind: ContentKind, slug?: string) {
  const base = kind === "announcements" ? "/announcements" : "/events";
  const adminBase = CONTENT_KIND_META[kind].basePath;
  revalidatePath("/");
  revalidatePath(base);
  if (slug) revalidatePath(`${base}/${slug}`);
  revalidatePath(adminBase);
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/logs");
}

function clean(input: unknown) {
  const raw = (input ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof raw[k] === "string" ? normalizePersian(raw[k] as string) : raw[k]);
  return {
    title: str("title"),
    slug: str("slug"),
    summary: str("summary"),
    content: str("content"),
    contentFormat: raw.contentFormat,
    image: str("image"),
    status: raw.status,
    priority: raw.priority,
    isPinned: raw.isPinned === true,
    expiresAt: str("expiresAt"),
    startAt: str("startAt"),
    endAt: str("endAt"),
    location: str("location"),
  };
}

type NormalizedEntry = {
  title: string;
  slug: string;
  summary: string;
  content: string;
  contentText: string;
  contentFormat: ContentFormat;
  image: string;
  status: "DRAFT" | "PUBLISHED";
  announcement?: { priority: AnnouncementPriority; isPinned: boolean; expiresAt: Date | null };
  event?: { startAt: Date; endAt: Date | null; location: string | null };
};

function parseEntry(
  kind: ContentKind,
  input: unknown,
): { ok: true; data: NormalizedEntry } | { ok: false; message: string; fieldErrors: Record<string, string> } {
  const raw = clean(input);
  if (kind === "announcements") {
    const parsed = announcementSchema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    }
    const d = parsed.data;
    const prepared = prepareStoredContent(d.contentFormat, d.content);
    return {
      ok: true,
      data: {
        title: d.title,
        slug: d.slug,
        summary: d.summary,
        ...prepared,
        image: d.image,
        status: d.status,
        announcement: {
          priority: d.priority,
          isPinned: d.isPinned,
          expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        },
      },
    };
  }
  const parsed = eventSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
  }
  const d = parsed.data;
  const prepared = prepareStoredContent(d.contentFormat, d.content);
  return {
    ok: true,
    data: {
      title: d.title,
      slug: d.slug,
      summary: d.summary,
      ...prepared,
      image: d.image,
      status: d.status,
      event: {
        startAt: new Date(d.startAt),
        endAt: d.endAt ? new Date(d.endAt) : null,
        location: d.location ? d.location : null,
      },
    },
  };
}

function entryFields(e: NormalizedEntry) {
  return {
    title: e.title,
    slug: e.slug,
    summary: e.summary,
    content: e.content,
    contentText: e.contentText,
    contentFormat: e.contentFormat,
    image: e.image || null,
    status: e.status,
    ...(e.announcement
      ? { priority: e.announcement.priority, isPinned: e.announcement.isPinned, expiresAt: e.announcement.expiresAt }
      : {}),
    ...(e.event ? { startAt: e.event.startAt, endAt: e.event.endAt, location: e.event.location } : {}),
  };
}

function snapshotOf(kind: ContentKind, doc: EntryDoc) {
  return {
    kind,
    title: doc.title,
    slug: doc.slug,
    summary: doc.summary,
    image: doc.image ?? null,
    status: doc.status,
    publishedAt: doc.publishedAt ? doc.publishedAt.toISOString() : null,
    deletedAt: doc.deletedAt ? doc.deletedAt.toISOString() : null,
    ...(kind === "announcements"
      ? {
          priority: doc.priority ?? "normal",
          isPinned: !!doc.isPinned,
          expiresAt: doc.expiresAt ? doc.expiresAt.toISOString() : null,
        }
      : {
          startAt: doc.startAt ? new Date(doc.startAt).toISOString() : null,
          endAt: doc.endAt ? doc.endAt.toISOString() : null,
          location: doc.location ?? null,
        }),
    contentLength: doc.content.length,
    contentFormat: doc.contentFormat ?? "plain",
    contentHash: createHash("sha256").update(doc.content).digest("hex").slice(0, 16),
  };
}

function snapshotOfInput(kind: ContentKind, e: NormalizedEntry, publishedAt: Date | null, deletedAt: Date | null) {
  return {
    kind,
    title: e.title,
    slug: e.slug,
    summary: e.summary,
    image: e.image || null,
    status: e.status,
    publishedAt: publishedAt ? publishedAt.toISOString() : null,
    deletedAt: deletedAt ? deletedAt.toISOString() : null,
    ...(e.announcement
      ? {
          priority: e.announcement.priority,
          isPinned: e.announcement.isPinned,
          expiresAt: e.announcement.expiresAt ? e.announcement.expiresAt.toISOString() : null,
        }
      : {}),
    ...(e.event
      ? {
          startAt: e.event.startAt.toISOString(),
          endAt: e.event.endAt ? e.event.endAt.toISOString() : null,
          location: e.event.location,
        }
      : {}),
    contentLength: e.content.length,
    contentFormat: e.contentFormat,
    contentHash: createHash("sha256").update(e.content).digest("hex").slice(0, 16),
  };
}

const ERR_SLUG: Record<string, string> = { slug: "این شناسه قبلاً استفاده شده است." };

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
    console.error("[content.action]", e);
    return { ok: false, message: "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کنید." };
  }
}

const INVALID_KIND = "نوع محتوا نامعتبر است.";

export async function createEntryAction(kind: ContentKind, input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!isContentKind(kind)) return { ok: false, message: INVALID_KIND };
    const meta = CONTENT_KIND_META[kind];
    if (!canCreateContent(admin, meta.section)) return { ok: false, message: `شما اجازه ایجاد ${meta.label} ندارید.` };
    const parsed = parseEntry(kind, input);
    if (!parsed.ok) return { ok: false, fieldErrors: parsed.fieldErrors, message: parsed.message };
    const data = parsed.data;
    if (data.status === "PUBLISHED" && !canPublishContent(admin, meta.section)) {
      return {
        ok: false,
        fieldErrors: {
          status: `نویسنده نمی‌تواند ${meta.label} را مستقیماً منتشر کند؛ ابتدا آن را برای بررسی ارسال کنید.`,
        },
      };
    }
    await connectDB();
    const model = entryModel(kind);
    const ip = getClientIp(await headers());
    if (await model.exists({ slug: data.slug })) {
      return { ok: false, fieldErrors: ERR_SLUG };
    }

    const now = new Date();
    const publishedAt = data.status === "PUBLISHED" ? now : null;
    const fields = entryFields(data);
    const after = snapshotOfInput(kind, data, publishedAt, null);

    try {
      const outcome = await runAuditedWrite({
        actorId: admin.id,
        action: "CREATE",
        entityType: meta.entityType,
        description: `ایجاد ${meta.label} «${data.title}»`,
        after,
        ipAddress: ip,
        mutate: async ({ auditId, entityId }) => {
          await model.create({
            _id: entityId,
            ...fields,
            publishedAt,
            authorId: new Types.ObjectId(admin.id),
            updatedById: new Types.ObjectId(admin.id),
            lastAuditId: auditId,
            appliedAuditIds: [auditId],
          });
          return entityId;
        },
      });
      revalidateEntries(kind);
      return { ok: true, data: { id: outcome.data.toString() }, message: `${meta.label} ایجاد شد.` };
    } catch (e) {
      if (isDuplicateKeyError(e)) return { ok: false, fieldErrors: ERR_SLUG };
      throw e;
    }
  });
}

export async function updateEntryAction(kind: ContentKind, id: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!isContentKind(kind)) return { ok: false, message: INVALID_KIND };
    const meta = CONTENT_KIND_META[kind];
    if (!isObjectId(id)) return { ok: false, message: "شناسه نامعتبر است." };
    await connectDB();
    const model = entryModel(kind);
    const existing = await model.findOne({ _id: id, deletedAt: null }).lean<EntryDoc | null>();
    if (!existing) return { ok: false, message: `${meta.label} پیدا نشد یا حذف شده است.` };
    if (!canEditContent(admin, meta.section, { authorId: existing.authorId.toString() })) {
      return { ok: false, message: `شما اجازه ویرایش این ${meta.label} را ندارید.` };
    }
    const parsed = parseEntry(kind, input);
    if (!parsed.ok) return { ok: false, fieldErrors: parsed.fieldErrors, message: parsed.message };
    const data = parsed.data;
    if (data.status === "PUBLISHED" && !canPublishContent(admin, meta.section)) {
      return {
        ok: false,
        fieldErrors: {
          status: `نویسنده نمی‌تواند ${meta.label} را مستقیماً منتشر کند؛ ابتدا آن را برای بررسی ارسال کنید.`,
        },
      };
    }
    const slugOwner = await model.findOne({ slug: data.slug }).select("_id").lean<{ _id: Types.ObjectId } | null>();
    if (slugOwner && slugOwner._id.toString() !== id) {
      return { ok: false, fieldErrors: ERR_SLUG };
    }

    const ip = getClientIp(await headers());
    const now = new Date();
    const nextPublishedAt = data.status === "PUBLISHED" ? (existing.publishedAt ?? now) : existing.publishedAt;
    const before = snapshotOf(kind, existing);
    const after = snapshotOfInput(kind, data, nextPublishedAt, existing.deletedAt);
    const fields = entryFields(data);

    try {
      const outcome = await runAuditedWrite({
        actorId: admin.id,
        action: "UPDATE",
        entityType: meta.entityType,
        entityId: id,
        description: `ویرایش ${meta.label} «${data.title}»`,
        before,
        after,
        ipAddress: ip,
        mutate: async ({ auditId }) => {
          const updated = await model
            .findOneAndUpdate(
              { _id: id, deletedAt: null },
              {
                $set: {
                  ...fields,
                  publishedAt: nextPublishedAt,
                  updatedById: new Types.ObjectId(admin.id),
                  lastAuditId: auditId,
                },
                $push: { appliedAuditIds: auditId },
              },
              { returnDocument: "after", runValidators: true },
            )
            .lean<{ _id: Types.ObjectId } | null>();
          if (!updated) throw new MutationNotAppliedError();
          return updated;
        },
      });
      revalidateEntries(kind, existing.slug);
      revalidateEntries(kind, data.slug);
      return { ok: true, data: { id: outcome.data._id.toString() }, message: "تغییرات ذخیره شد." };
    } catch (e) {
      if (isDuplicateKeyError(e)) return { ok: false, fieldErrors: ERR_SLUG };
      throw e;
    }
  });
}

export async function deleteEntryAction(kind: ContentKind, id: string): Promise<ActionResult> {
  return guard(async (): Promise<ActionResult> => {
    const admin = await assertAdmin();
    if (!isContentKind(kind)) return { ok: false, message: INVALID_KIND };
    const meta = CONTENT_KIND_META[kind];
    if (!isObjectId(id)) return { ok: false, message: "شناسه نامعتبر است." };
    await connectDB();
    const model = entryModel(kind);
    const existing = await model.findOne({ _id: id, deletedAt: null }).lean<EntryDoc | null>();
    if (!existing) return { ok: false, message: `${meta.label} پیدا نشد یا قبلاً حذف شده است.` };
    if (!canDeleteContent(admin, meta.section, { authorId: existing.authorId.toString() })) {
      return { ok: false, message: `شما اجازه حذف این ${meta.label} را ندارید.` };
    }

    const ip = getClientIp(await headers());
    const now = new Date();
    const before = snapshotOf(kind, existing);
    const after = { ...before, deletedAt: now.toISOString() };

    await runAuditedWrite({
      actorId: admin.id,
      action: "DELETE",
      entityType: meta.entityType,
      entityId: id,
      description: `حذف ${meta.label} «${existing.title}»`,
      before,
      after,
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const updated = await model
          .findOneAndUpdate(
            { _id: id, deletedAt: null },
            {
              $set: { deletedAt: now, updatedById: new Types.ObjectId(admin.id), lastAuditId: auditId },
              $push: { appliedAuditIds: auditId },
            },
            { returnDocument: "after", runValidators: true },
          )
          .lean<{ _id: Types.ObjectId } | null>();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });
    revalidateEntries(kind, existing.slug);
    return { ok: true, message: `${meta.label} حذف شد.` };
  });
}

/** ارسال اطلاعیه/رویداد پیش‌نویس یا ردشده به صف بررسی؛ فقط نویسنده مالک یا مدیر ارشد. */
export async function submitEntryForReviewAction(kind: ContentKind, id: string): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!isContentKind(kind)) return { ok: false, message: INVALID_KIND };
    const meta = CONTENT_KIND_META[kind];
    if (!isObjectId(id)) return { ok: false, message: "شناسه نامعتبر است." };
    await connectDB();
    const model = entryModel(kind);
    const existing = await model.findOne({ _id: id, deletedAt: null }).lean<EntryDoc | null>();
    if (!existing) return { ok: false, message: `${meta.label} پیدا نشد یا حذف شده است.` };
    const isOwner = existing.authorId.toString() === admin.id;
    if (!isOwner && admin.role !== "SUPER_ADMIN") {
      return { ok: false, message: `فقط نویسنده ${meta.label} می‌تواند آن را برای بررسی ارسال کند.` };
    }
    if (existing.status !== "DRAFT" && existing.status !== "REJECTED") {
      return { ok: false, message: `فقط ${meta.label} پیش‌نویس یا ردشده قابل ارسال برای بررسی است.` };
    }
    const ip = getClientIp(await headers());
    const now = new Date();
    await runAuditedWrite({
      actorId: admin.id,
      action: "SUBMIT_REVIEW",
      entityType: meta.entityType,
      entityId: id,
      description: `ارسال ${meta.label} «${existing.title}» برای بررسی`,
      before: { title: existing.title, slug: existing.slug, status: existing.status },
      after: { title: existing.title, slug: existing.slug, status: "PENDING_REVIEW", submittedAt: now.toISOString() },
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const updated = await model
          .findOneAndUpdate(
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
          )
          .lean<{ _id: Types.ObjectId } | null>();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });
    await notifyContentSubmitted({
      section: meta.section,
      actorId: admin.id,
      actorUsername: admin.username,
      id,
      title: existing.title,
    });
    revalidateEntries(kind);
    revalidatePath("/admin/notifications");
    return { ok: true, data: { id }, message: `${meta.label} برای بررسی ارسال شد.` };
  });
}

/** تأیید/انتشار، رد یا درخواست اصلاح اطلاعیه/رویداد در انتظار بررسی. */
export async function reviewEntryAction(
  kind: ContentKind,
  id: string,
  decision: string,
  note?: string,
): Promise<ActionResult<{ id: string; status: NewsStatus }>> {
  return guard<{ id: string; status: NewsStatus }>(async () => {
    const admin = await assertAdmin();
    if (!isContentKind(kind)) return { ok: false, message: INVALID_KIND };
    const meta = CONTENT_KIND_META[kind];
    if (!isObjectId(id)) return { ok: false, message: "شناسه نامعتبر است." };
    if (!isReviewDecision(decision)) return { ok: false, message: "تصمیم بررسی نامعتبر است." };
    if (!canReviewContent(admin, meta.section)) return { ok: false, message: `شما اجازه بررسی ${meta.label} را ندارید.` };
    const reviewNote = typeof note === "string" ? normalizePersian(note).trim().slice(0, 1000) : "";
    if (decision !== "APPROVE" && reviewNote.length < 3) {
      return {
        ok: false,
        message: decision === "REJECT" ? `دلیل رد ${meta.label} را بنویسید.` : `دلیل درخواست اصلاح ${meta.label} را بنویسید.`,
      };
    }
    await connectDB();
    const model = entryModel(kind);
    const existing = await model.findOne({ _id: id, deletedAt: null }).lean<EntryDoc | null>();
    if (!existing) return { ok: false, message: `${meta.label} پیدا نشد یا حذف شده است.` };
    if (existing.status !== "PENDING_REVIEW") {
      return { ok: false, message: `فقط ${meta.label} در انتظار بررسی قابل تأیید، رد یا درخواست اصلاح است.` };
    }
    const nextStatus = nextStatusForReview(decision);
    const action = decision === "APPROVE" ? "APPROVE" : decision === "REJECT" ? "REJECT" : "REQUEST_CHANGES";
    const description =
      decision === "APPROVE"
        ? `تأیید و انتشار ${meta.label} «${existing.title}»`
        : decision === "REJECT"
          ? `رد ${meta.label} «${existing.title}»`
          : `درخواست اصلاح ${meta.label} «${existing.title}»`;
    const ip = getClientIp(await headers());
    const now = new Date();
    const publishedAt =
      nextStatus === "PUBLISHED" ? (existing.publishedAt ?? now) : nextStatus === "REJECTED" ? null : existing.publishedAt;

    await runAuditedWrite({
      actorId: admin.id,
      action,
      entityType: meta.entityType,
      entityId: id,
      description,
      before: { title: existing.title, status: existing.status, reviewNote: existing.reviewNote },
      after: { title: existing.title, status: nextStatus, reviewNote: reviewNote || null, publishedAt: publishedAt?.toISOString() ?? null },
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const updated = await model
          .findOneAndUpdate(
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
          )
          .lean<{ _id: Types.ObjectId } | null>();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });
    await notifyContentReviewed({
      section: meta.section,
      actorId: admin.id,
      actorUsername: admin.username,
      id,
      title: existing.title,
      authorId: existing.authorId.toString(),
      decision,
      note: reviewNote || undefined,
    });
    revalidateEntries(kind, existing.slug);
    revalidatePath("/admin/notifications");
    return { ok: true, data: { id, status: nextStatus }, message: "بررسی ثبت شد." };
  });
}
