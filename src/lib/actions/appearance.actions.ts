"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { MediaAsset, SiteSettings } from "@/models";
import { assertAdmin, PasswordChangeRequiredError, UnauthorizedError } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { appearanceSchema } from "@/lib/validations/appearance";
import { type ActionResult, zodFieldErrors } from "@/lib/validations/common";
import {
  AuditUnavailableError,
  MutationNotAppliedError,
  runAuditedWrite,
} from "@/lib/audit";
import { getClientIp } from "@/lib/utils/ip";
import { normalizePersian } from "@/lib/utils/persian";
import type { SitePalette } from "@/lib/content/appearance";
import { isDemoMode } from "@/lib/env";
import { DemoReadOnlyError, demoReadOnlyResult } from "@/lib/demo/guard";

const DENY_APPEARANCE = "شما اجازه مدیریت نمای سایت را ندارید.";
const INVALID_MEDIA = "تصویر انتخاب‌شده پیدا نشد یا قبلاً حذف شده است.";
const MEDIA_KEYS = ["logoMediaId", "heroImageMediaId", "defaultNewsImageMediaId"] as const;
const SECTION_KEYS = ["hero", "news", "fields", "services"] as const;

type SettingsDoc = {
  siteName: string;
  primaryPalette: SitePalette;
  logoMediaId: Types.ObjectId | null;
  heroImageMediaId: Types.ObjectId | null;
  defaultNewsImageMediaId: Types.ObjectId | null;
  sectionImages?: Partial<Record<(typeof SECTION_KEYS)[number], string | null>>;
};

const SETTINGS_FIELDS = "siteName primaryPalette logoMediaId heroImageMediaId defaultNewsImageMediaId sectionImages";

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
    if (e instanceof AuditUnavailableError) {
      return { ok: false, message: "ثبت گزارش فعالیت ممکن نشد؛ تغییر انجام نشد." };
    }
    console.error("[appearance.action]", e);
    return { ok: false, message: "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کنید." };
  }
}

function cleanAppearance(input: unknown) {
  const raw = (input ?? {}) as Record<string, unknown>;
  const sectionRaw =
    raw.sectionImages && typeof raw.sectionImages === "object" && !Array.isArray(raw.sectionImages)
      ? (raw.sectionImages as Record<string, unknown>)
      : {};
  const text = (source: Record<string, unknown>, key: string, normalize = false) => {
    const value = source[key];
    if (value == null) return "";
    if (typeof value !== "string") return value;
    return normalize ? normalizePersian(value) : value;
  };
  return {
    siteName: text(raw, "siteName", true),
    primaryPalette: raw.primaryPalette,
    logoMediaId: text(raw, "logoMediaId"),
    heroImageMediaId: text(raw, "heroImageMediaId"),
    defaultNewsImageMediaId: text(raw, "defaultNewsImageMediaId"),
    sectionImages: {
      hero: text(sectionRaw, "hero"),
      news: text(sectionRaw, "news"),
      fields: text(sectionRaw, "fields"),
      services: text(sectionRaw, "services"),
    },
  };
}

function snapshot(doc: SettingsDoc | null) {
  if (!doc) return null;
  return {
    siteName: doc.siteName,
    primaryPalette: doc.primaryPalette,
    logoMediaId: doc.logoMediaId?.toString() ?? null,
    heroImageMediaId: doc.heroImageMediaId?.toString() ?? null,
    defaultNewsImageMediaId: doc.defaultNewsImageMediaId?.toString() ?? null,
    sectionImages: {
      hero: doc.sectionImages?.hero ?? null,
      news: doc.sectionImages?.news ?? null,
      fields: doc.sectionImages?.fields ?? null,
      services: doc.sectionImages?.services ?? null,
    },
  };
}

function revalidateAppearance() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/appearance");
  revalidatePath("/admin/media");
  revalidatePath("/admin/logs");
  revalidatePath("/admin/dashboard");
}

export async function updateAppearanceAction(input: unknown): Promise<ActionResult> {
  return guard(async (): Promise<ActionResult> => {
    const admin = await assertAdmin();
    if (!hasPermission(admin, "MANAGE_APPEARANCE")) return { ok: false, message: DENY_APPEARANCE };

    const parsed = appearanceSchema.safeParse(cleanAppearance(input));
    if (!parsed.success) {
      return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    }
    const d = parsed.data;
    await connectDB();

    const mediaIds = MEDIA_KEYS.map((k) => d[k]).filter(Boolean);
    const sectionUrls = SECTION_KEYS.map((k) => d.sectionImages[k]).filter(Boolean);
    const or: Record<string, unknown>[] = [];
    if (mediaIds.length > 0) or.push({ _id: { $in: mediaIds } });
    if (sectionUrls.length > 0) or.push({ url: { $in: sectionUrls } });
    const assets = or.length
      ? await MediaAsset.find({ deletedAt: null, $or: or })
          .select("_id url")
          .lean<Array<{ _id: Types.ObjectId; url: string }>>()
      : [];
    const validIds = new Set(assets.map((a) => a._id.toString()));
    const validUrls = new Set(assets.map((a) => a.url));

    const fieldErrors: Record<string, string> = {};
    for (const key of MEDIA_KEYS) {
      if (d[key] && !validIds.has(d[key])) fieldErrors[key] = INVALID_MEDIA;
    }
    for (const key of SECTION_KEYS) {
      const url = d.sectionImages[key];
      if (url && !validUrls.has(url)) fieldErrors[`sectionImages.${key}`] = INVALID_MEDIA;
    }
    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, fieldErrors, message: "تصاویر انتخاب‌شده را بررسی کنید." };
    }

    const existing = await SiteSettings.findOne({ _id: "site" })
      .select(SETTINGS_FIELDS)
      .lean<SettingsDoc | null>();
    const before = snapshot(existing);
    const fields = {
      siteName: d.siteName,
      primaryPalette: d.primaryPalette,
      logoMediaId: d.logoMediaId || null,
      heroImageMediaId: d.heroImageMediaId || null,
      defaultNewsImageMediaId: d.defaultNewsImageMediaId || null,
      sectionImages: {
        hero: d.sectionImages.hero || null,
        news: d.sectionImages.news || null,
        fields: d.sectionImages.fields || null,
        services: d.sectionImages.services || null,
      },
    };

    const ip = getClientIp(await headers());
    await runAuditedWrite({
      actorId: admin.id,
      action: "SETTINGS_UPDATE",
      entityType: "SiteSettings",
      description: `ویرایش نمای سایت «${d.siteName}»`,
      before,
      after: fields,
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const updated = await SiteSettings.findOneAndUpdate(
          { _id: "site" },
          {
            $set: { ...fields, updatedById: admin.id, lastAuditId: auditId },
            $push: { appliedAuditIds: auditId },
          },
          { returnDocument: "after", runValidators: true, upsert: true },
        ).lean<{ _id: string } | null>();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });

    revalidateAppearance();
    return { ok: true, message: "تنظیمات نمای سایت ذخیره شد." };
  });
}
