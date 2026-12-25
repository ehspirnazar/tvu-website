import "server-only";
import { Types } from "mongoose";
import { connectDB } from "../db/mongoose";
import { assertNotDemoMode } from "../demo/guard";
import { AuditLog } from "../../models/AuditLog";
import type { AuditAction } from "../../models/enums";
import { safeAuditError, sanitizeForAudit } from "./sanitize";

export class AuditUnavailableError extends Error {
  code = "AUDIT_UNAVAILABLE";
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "AuditUnavailableError";
  }
}

export class MutationNotAppliedError extends Error {
  code = "MUTATION_NOT_APPLIED";
  constructor(message = "سند مورد نظر برای تغییر پیدا نشد یا هم‌زمان تغییر کرده است.") {
    super(message);
    this.name = "MutationNotAppliedError";
  }
}

export type AuditableEntityType =
  | "AdminUser"
  | "NewsCategory"
  | "News"
  | "Announcement"
  | "Event"
  | "EducationCategory"
  | "QuickLink"
  | "SiteSettings"
  | "MediaAsset"
  | "Notification";

export type AuditInput = {
  actorId: string | Types.ObjectId;
  action: AuditAction;
  entityType: AuditableEntityType;
  entityId?: string | Types.ObjectId | null;
  description: string;
  before?: unknown;
  after?: unknown;
  ipAddress?: string | null;
};

export type PendingAudit = { auditId: Types.ObjectId; entityId: Types.ObjectId };
export type AuditedWriteOutcome<T> = {
  data: T;
  auditId: string;
  /** PENDING یعنی تغییر اعمال شده اما commit لاگ ناموفق بوده و Recovery بعداً آن را COMMITTED می‌کند. */
  auditStatus: "COMMITTED" | "PENDING";
};

function toObjectId(value: string | Types.ObjectId, label: string): Types.ObjectId {
  if (value instanceof Types.ObjectId) return value;
  if (typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value)) return new Types.ObjectId(value);
  throw new Error(`شناسه ${label} نامعتبر است.`);
}

/**
 * مرحله ۱: ثبت رکورد PENDING با auditId یکتا.
 * اگر این مرحله شکست بخورد، هیچ تغییر اصلی مجاز نیست.
 */
export async function beginPendingAudit(input: AuditInput): Promise<PendingAudit> {
  assertNotDemoMode();
  await connectDB();
  const auditId = new Types.ObjectId();
  let entityId: Types.ObjectId;
  let actorId: Types.ObjectId;
  try {
    actorId = toObjectId(input.actorId, "actorId");
    entityId = input.entityId ? toObjectId(input.entityId, "entityId") : new Types.ObjectId();
  } catch (err) {
    throw new AuditUnavailableError("ثبت AuditLog ممکن نشد؛ تغییر انجام نشد.", { cause: err });
  }

  try {
    await AuditLog.create({
      _id: auditId,
      auditId,
      actorId,
      action: input.action,
      entityType: input.entityType,
      entityId,
      description: input.description.slice(0, 500),
      beforeData: sanitizeForAudit(input.before),
      afterData: sanitizeForAudit(input.after),
      ipAddress: input.ipAddress ?? null,
      status: "PENDING",
      attempts: 1,
    });
  } catch (err) {
    throw new AuditUnavailableError("ثبت AuditLog ممکن نشد؛ تغییر انجام نشد.", { cause: err });
  }
  return { auditId, entityId };
}

/** مرحله ۳: تبدیل Idempotent لاگ PENDING به COMMITTED. در صورت خطا false برمی‌گرداند. */
export async function commitAudit(auditId: Types.ObjectId | string): Promise<boolean> {
  const id = toObjectId(auditId, "auditId");
  try {
    const res = await AuditLog.updateOne(
      { auditId: id, status: "PENDING" },
      {
        $set: { status: "COMMITTED", committedAt: new Date(), lastError: null },
        $inc: { attempts: 1 },
      },
    );
    if (res.matchedCount > 0) return true;
    const current = await AuditLog.findOne({ auditId: id }).select("status").lean();
    return current?.status === "COMMITTED";
  } catch (err) {
    console.error("[audit] commit failed:", safeAuditError(err));
    return false;
  }
}

/** علامت‌گذاری لاگ به FAILED پس از شکست تغییر اصلی؛ خطای این مرحله نباید خطای اصلی را بپوشاند. */
export async function failAudit(auditId: Types.ObjectId | string, error: unknown): Promise<void> {
  try {
    const id = toObjectId(auditId, "auditId");
    await AuditLog.updateOne(
      { auditId: id, status: "PENDING" },
      {
        $set: { status: "FAILED", recoveredAt: new Date(), lastError: safeAuditError(error) },
        $inc: { attempts: 1 },
      },
    );
  } catch (err) {
    // اگر دیتابیس در دسترس نیست، رکورد PENDING می‌ماند و Recovery بعداً آن را تعیین‌تکلیف می‌کند.
    console.error("[audit] failAudit failed:", safeAuditError(err));
  }
}

/**
 * اجرای یک عملیات نوشتنی با الگوی Pending Audit:
 *   1) درج PENDING  2) تغییر سند + ثبت lastAuditId/appliedAuditIds  3) COMMITTED
 *
 * تابع mutate موظف است auditId را در همان سند تغییر یافته ذخیره کند
 * (lastAuditId و افزودن به appliedAuditIds) تا تشخیص وضعیت پس از قطع برنامه ممکن باشد.
 */
export async function runAuditedWrite<T>(
  input: AuditInput & { mutate: (ctx: PendingAudit) => Promise<T> },
): Promise<AuditedWriteOutcome<T>> {
  const { mutate, ...auditInput } = input;
  const pending = await beginPendingAudit(auditInput);

  let data: T;
  try {
    data = await mutate(pending);
  } catch (err) {
    await failAudit(pending.auditId, err);
    throw err;
  }

  const committed = await commitAudit(pending.auditId);
  return {
    data,
    auditId: pending.auditId.toString(),
    auditStatus: committed ? "COMMITTED" : "PENDING",
  };
}

/** برای رویدادهای بدون تغییر سند (مثل خروج): یک رکورد COMMITTED با auditId یکتا ثبت می‌شود. */
export async function writeStandaloneAudit(input: AuditInput): Promise<string> {
  assertNotDemoMode();
  await connectDB();
  const auditId = new Types.ObjectId();
  try {
    const actorId = toObjectId(input.actorId, "actorId");
    const entityId = input.entityId ? toObjectId(input.entityId, "entityId") : null;
    await AuditLog.create({
      _id: auditId,
      auditId,
      actorId,
      action: input.action,
      entityType: input.entityType,
      entityId,
      description: input.description.slice(0, 500),
      beforeData: sanitizeForAudit(input.before),
      afterData: sanitizeForAudit(input.after),
      ipAddress: input.ipAddress ?? null,
      status: "COMMITTED",
      attempts: 1,
      committedAt: new Date(),
    });
  } catch (err) {
    throw new AuditUnavailableError("ثبت AuditLog ممکن نشد.", { cause: err });
  }
  return auditId.toString();
}

/** نگاشت entityType به نام Collection برای بازیابی فقط‌خواندنی وضعیت سند. */
const RECOVERABLE_COLLECTIONS: Record<string, string> = {
  AdminUser: "AdminUser",
  NewsCategory: "NewsCategory",
  News: "News",
  Announcement: "Announcement",
  Event: "Event",
  EducationCategory: "EducationCategory",
  QuickLink: "QuickLink",
  SiteSettings: "SiteSettings",
  MediaAsset: "MediaAsset",
  Notification: "Notification",
};

export type RecoveryOptions = {
  /** لاگ‌های جدیدتر از این مدت دست‌نخورده می‌مانند تا با عملیات در حال اجرا تداخل نکنند. */
  minAgeMs?: number;
  limit?: number;
  now?: Date;
  entityType?: string;
  entityId?: string;
};

export type RecoveryResult = {
  inspected: number;
  recovered: number;
  failed: number;
  skipped: number;
};

/**
 * بازیابی لاگ‌های PENDING:
 * - اگر سند مربوطه auditId را در lastAuditId یا appliedAuditIds داشته باشد => عملیات اعمال شده => COMMITTED
 * - در غیر این صورت => عملیات اعمال نشده => FAILED
 * تشخیص فقط بر اساس auditId ثبت‌شده در سند است، نه مقایسه beforeData/afterData.
 */
export async function recoverPendingAudits(options: RecoveryOptions = {}): Promise<RecoveryResult> {
  const minAgeMs = options.minAgeMs ?? 30_000;
  const limit = Math.min(Math.max(options.limit ?? 100, 1), 500);
  const now = options.now ?? new Date();
  const result: RecoveryResult = { inspected: 0, recovered: 0, failed: 0, skipped: 0 };

  await connectDB();
  const db = AuditLog.db;

  const filter: Record<string, unknown> = {
    status: "PENDING",
    createdAt: { $lte: new Date(now.getTime() - minAgeMs) },
  };
  if (options.entityType) filter.entityType = options.entityType;
  if (options.entityId) {
    if (!/^[0-9a-fA-F]{24}$/.test(options.entityId)) return result;
    filter.entityId = new Types.ObjectId(options.entityId);
  }

  const pending = await AuditLog.find(filter)
    .sort({ createdAt: 1 })
    .limit(limit)
    .lean();

  for (const audit of pending) {
    result.inspected++;
    const auditKey = audit.auditId ?? audit._id;
    const collectionName = RECOVERABLE_COLLECTIONS[audit.entityType];
    if (!collectionName) {
      result.skipped++;
      continue;
    }

    try {
      const docFilter: Record<string, unknown> =
        audit.entityType === "SiteSettings" ? { _id: "site" } : { _id: audit.entityId };
      const doc = audit.entityType === "SiteSettings"
        ? await db.collection(collectionName).findOne(docFilter, { projection: { lastAuditId: 1, appliedAuditIds: 1 } })
        : audit.entityId
          ? await db.collection(collectionName).findOne(docFilter, { projection: { lastAuditId: 1, appliedAuditIds: 1 } })
          : null;

      const applied = !!doc && auditAppliedInDocument(doc, auditKey);
      const nowDate = new Date();
      const update = applied
        ? {
            $set: {
              status: "COMMITTED" as const,
              committedAt: audit.committedAt ?? nowDate,
              recoveredAt: nowDate,
              lastError: null,
            },
            $inc: { attempts: 1 },
          }
        : {
            $set: {
              status: "FAILED" as const,
              recoveredAt: nowDate,
              lastError: "سند تغییر مورد انتظار را ندارد؛ عملیات اعمال نشده است.",
            },
            $inc: { attempts: 1 },
          };

      const res = await AuditLog.updateOne({ _id: audit._id, status: "PENDING" }, update);
      if (res.matchedCount > 0) {
        if (applied) result.recovered++;
        else result.failed++;
      } else {
        result.skipped++;
      }
    } catch (err) {
      console.error("[audit] recovery failed for", audit._id.toString(), safeAuditError(err));
      result.skipped++;
    }
  }

  return result;
}

function auditAppliedInDocument(doc: Record<string, unknown>, auditKey: Types.ObjectId): boolean {
  if (doc.lastAuditId && String(doc.lastAuditId) === auditKey.toString()) return true;
  return Array.isArray(doc.appliedAuditIds) && doc.appliedAuditIds.some((id) => String(id) === auditKey.toString());
}
