"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { MediaAsset } from "@/models";
import type { MediaMimeType } from "@/models/enums";
import { assertAdmin, PasswordChangeRequiredError, UnauthorizedError } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { type ActionResult } from "@/lib/validations/common";
import {
  AuditUnavailableError,
  MutationNotAppliedError,
  runAuditedWrite,
} from "@/lib/audit";
import { getClientIp } from "@/lib/utils/ip";
import { isObjectId } from "@/lib/utils/object-id";
import { toFa } from "@/lib/utils/persian";
import {
  MAX_UPLOAD_BYTES,
  MediaValidationError,
  StorageError,
  getStorageAdapter,
  validateMediaUpload,
} from "@/lib/storage";
import { readImageDimensions } from "@/lib/media/image-dimensions";
import { getMediaUsage } from "@/services/admin-media.service";
import { isDemoMode } from "@/lib/env";
import { DemoReadOnlyError, demoReadOnlyResult } from "@/lib/demo/guard";

const DENY_MEDIA = "شما اجازه مدیریت رسانه را ندارید.";
const NOT_FOUND_MEDIA = "تصویر پیدا نشد یا قبلاً حذف شده است.";

type MediaDoc = {
  _id: Types.ObjectId;
  storageKey: string;
  url: string;
  originalName: string;
  mimeType: MediaMimeType;
  size: number;
  width: number | null;
  height: number | null;
  checksum: string | null;
};

const MEDIA_FIELDS = "storageKey url originalName mimeType size width height checksum";

async function guard<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  if (isDemoMode()) return demoReadOnlyResult();
  try {
    return await fn();
  } catch (e) {
    if (e instanceof DemoReadOnlyError) return demoReadOnlyResult();
    if (e instanceof UnauthorizedError) return { ok: false, message: "نشست شما منقضی شده است. دوباره وارد شوید." };
    if (e instanceof PasswordChangeRequiredError) {
      return { ok: false, message: "ابتدا باید رمز عبور را تغییر دهید؛ به صفحه «پروفایل من» بروید." };
    }
    if (e instanceof MutationNotAppliedError) return { ok: false, message: e.message };
    if (e instanceof MediaValidationError || e instanceof StorageError) return { ok: false, message: e.message };
    if (e instanceof AuditUnavailableError) {
      return { ok: false, message: "ثبت گزارش فعالیت ممکن نشد؛ تغییر انجام نشد." };
    }
    console.error("[media.action]", e);
    return { ok: false, message: "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کنید." };
  }
}

function revalidateMedia() {
  revalidatePath("/admin/media");
  revalidatePath("/admin/logs");
}

export async function uploadMediaAction(formData: FormData): Promise<ActionResult<{ id: string; url: string }>> {
  return guard<{ id: string; url: string }>(async () => {
    const admin = await assertAdmin();
    if (!hasPermission(admin, "MANAGE_MEDIA")) return { ok: false, message: DENY_MEDIA };

    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: "فایل تصویری را انتخاب کنید." };
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return { ok: false, message: "حجم فایل بیشتر از حد مجاز (۵ مگابایت) است." };
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    let validated: ReturnType<typeof validateMediaUpload>;
    try {
      validated = validateMediaUpload({
        bytes,
        declaredMimeType: file.type,
        originalName: file.name,
      });
    } catch (e) {
      if (e instanceof MediaValidationError) return { ok: false, message: e.message };
      throw e;
    }

    const dimensions = readImageDimensions(bytes, validated.mimeType);
    const checksum = createHash("sha256").update(bytes).digest("hex");
    const ip = getClientIp(await headers());
    await connectDB();

    const outcome = await runAuditedWrite({
      actorId: admin.id,
      action: "MEDIA_UPLOAD",
      entityType: "MediaAsset",
      description: `بارگذاری تصویر «${validated.originalName}»`,
      after: {
        originalName: validated.originalName,
        mimeType: validated.mimeType,
        size: validated.size,
        width: dimensions?.width ?? null,
        height: dimensions?.height ?? null,
        checksum,
      },
      ipAddress: ip,
      mutate: async ({ auditId, entityId }) => {
        let storageKey: string | null = null;
        try {
          const stored = await getStorageAdapter().save({
            bytes,
            declaredMimeType: validated.mimeType,
            originalName: validated.originalName,
          });
          storageKey = stored.storageKey;
          return await MediaAsset.create({
            _id: entityId,
            storageKey: stored.storageKey,
            url: stored.url,
            originalName: stored.originalName,
            mimeType: stored.mimeType,
            size: stored.size,
            width: dimensions?.width ?? null,
            height: dimensions?.height ?? null,
            checksum,
            uploadedById: admin.id,
            lastAuditId: auditId,
            appliedAuditIds: [auditId],
          });
        } catch (err) {
          if (storageKey) {
            try {
              await getStorageAdapter().delete(storageKey);
            } catch (cleanupErr) {
              console.error("[media.action] storage cleanup failed:", cleanupErr);
            }
          }
          throw err;
        }
      },
    });

    revalidateMedia();
    return {
      ok: true,
      data: { id: outcome.data._id.toString(), url: outcome.data.url },
      message: "تصویر با موفقیت بارگذاری شد.",
    };
  });
}

export async function deleteMediaAction(id: string): Promise<ActionResult> {
  return guard(async (): Promise<ActionResult> => {
    const admin = await assertAdmin();
    if (!hasPermission(admin, "MANAGE_MEDIA")) return { ok: false, message: DENY_MEDIA };
    if (!isObjectId(id)) return { ok: false, message: "شناسه تصویر نامعتبر است." };
    await connectDB();

    const existing = await MediaAsset.findOne({ _id: id, deletedAt: null })
      .select(MEDIA_FIELDS)
      .lean<MediaDoc | null>();
    if (!existing) return { ok: false, message: NOT_FOUND_MEDIA };

    const usage = await getMediaUsage(existing._id.toString(), existing.url);
    if (usage.total > 0) {
      const detail = usage.items.map((u) => `${u.label} (${toFa(u.count)})`).join("، ");
      return {
        ok: false,
        message: `این تصویر در حال استفاده است و قابل حذف نیست: ${detail}.`,
      };
    }

    const ip = getClientIp(await headers());
    const before = {
      storageKey: existing.storageKey,
      url: existing.url,
      originalName: existing.originalName,
      mimeType: existing.mimeType,
      size: existing.size,
      width: existing.width ?? null,
      height: existing.height ?? null,
      checksum: existing.checksum ?? null,
    };
    const deletedAt = new Date();
    await runAuditedWrite({
      actorId: admin.id,
      action: "MEDIA_DELETE",
      entityType: "MediaAsset",
      entityId: id,
      description: `حذف تصویر «${existing.originalName}»`,
      before,
      after: { deletedAt: deletedAt.toISOString() },
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const updated = await MediaAsset.findOneAndUpdate(
          { _id: id, deletedAt: null },
          { $set: { deletedAt, lastAuditId: auditId }, $push: { appliedAuditIds: auditId } },
          { returnDocument: "after" },
        ).lean<{ _id: Types.ObjectId } | null>();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });

    // فایل پس از ثبت حذف نرم پاک می‌شود؛ اگر حذف فایل شکست بخورد، رکورد حذف‌شده باقی می‌ماند
    // و فایل یتیم (بدون ارجاع) فقط با کلید تصادفی قابل دسترسی است.
    try {
      await getStorageAdapter().delete(existing.storageKey);
    } catch (err) {
      console.error("[media.action] file delete failed after soft-delete:", err);
    }

    revalidateMedia();
    return { ok: true, message: "تصویر حذف شد." };
  });
}
