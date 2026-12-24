import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Types } from "mongoose";
import { connectDB, disconnectDB } from "@/lib/db/mongoose";
import { getMongoDbName, isTestDatabaseName } from "@/lib/env";
import {
  AdminUser,
  AuditLog,
  AuditLogImmutableError,
  News,
  NewsCategory,
} from "@/models";
import type { ContentFormat, NewsStatus } from "@/models/enums";
import {
  beginPendingAudit,
  commitAudit,
  recoverPendingAudits,
  runAuditedWrite,
} from "@/lib/audit";

const TEST_URI = process.env.MONGODB_URI ?? "";
const TEST_DB = (() => {
  try {
    return getMongoDbName(TEST_URI);
  } catch {
    return "";
  }
})();
if (!isTestDatabaseName(TEST_DB)) {
  throw new Error(`آزمون یکپارچه فقط روی دیتابیس _test اجرا می‌شود؛ مقدار فعلی «${TEST_DB}» رد شد.`);
}

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const usernamePrefix = `it-${suffix}`;
const auditIds: Types.ObjectId[] = [];
const entityIds: Types.ObjectId[] = [];
const newsIds: Types.ObjectId[] = [];
const categoryIds: Types.ObjectId[] = [];
let actorId: Types.ObjectId;
let categoryId: Types.ObjectId;

type NewsDocInput = {
  _id?: Types.ObjectId;
  title?: string;
  slug?: string;
  excerpt?: string;
  content?: string;
  contentText?: string;
  contentFormat?: ContentFormat;
  publisher?: string;
  status?: NewsStatus;
  categoryId?: Types.ObjectId;
  authorId?: Types.ObjectId;
  updatedById?: Types.ObjectId;
  lastAuditId?: Types.ObjectId;
  appliedAuditIds?: Types.ObjectId[];
};

function newsDoc(overrides: NewsDocInput = {}) {
  return {
    title: "خبر آزمایشی",
    slug: `it-${suffix}-${Math.random().toString(36).slice(2, 10)}`,
    excerpt: "خلاصه آزمایشی برای آزمون یکپارچه",
    content: "متن آزمایشی برای آزمون یکپارچه که طول کافی دارد و کامل است.",
    contentText: "متن آزمایشی برای آزمون یکپارچه که طول کافی دارد و کامل است.",
    contentFormat: "plain" as ContentFormat,
    publisher: "آزمون",
    status: "DRAFT" as NewsStatus,
    categoryId,
    authorId: actorId,
    updatedById: actorId,
    ...overrides,
  };
}

beforeAll(async () => {
  await connectDB();
  await Promise.all([AdminUser.createIndexes(), NewsCategory.createIndexes(), News.createIndexes(), AuditLog.createIndexes()]);

  const actor = await AdminUser.create({
    username: `${usernamePrefix}-actor`,
    email: `${usernamePrefix}-actor@example.com`,
    passwordHash: "not-a-real-hash",
    role: "AUTHOR",
    permissions: [],
    isActive: true,
  });
  actorId = actor._id;

  const category = await NewsCategory.create({
    name: `دسته ${suffix}`,
    slug: `it-cat-${suffix}`,
  });
  categoryId = category._id;
  categoryIds.push(categoryId);
});

afterAll(async () => {
  try {
    const db = AuditLog.db;
    if (db) {
      // پاک‌سازی فقط اسناد ساخته‌شده توسط همین آزمون (با شناسه‌های ثبت‌شده)؛ AuditLog مدل حذف را ممنوع می‌کند.
      await db.collection("AuditLog").deleteMany({
        $or: [{ _id: { $in: auditIds } }, { entityId: { $in: entityIds } }, { actorId }],
      });
    }
    await News.deleteMany({ _id: { $in: newsIds } });
    await News.deleteMany({ slug: new RegExp(`^it-${suffix}`) });
    if (categoryIds.length) await NewsCategory.deleteMany({ _id: { $in: categoryIds } });
    await AdminUser.deleteMany({ username: new RegExp(`^${usernamePrefix}`) });
  } finally {
    await disconnectDB();
  }
});

describe("Audit Engine — Pending/Commit/Recovery", () => {
  it("عملیات موفق: auditId یکتا در سند و AuditLog ثبت می‌شود و داده حساس پاک می‌شود", async () => {
    const entityId = new Types.ObjectId();
    entityIds.push(entityId);

    const outcome = await runAuditedWrite({
      actorId,
      action: "CREATE",
      entityType: "News",
      entityId,
      description: "ایجاد خبر آزمایشی",
      before: {
        passwordHash: "should-never-be-stored",
        accessToken: "should-never-be-stored",
        sessionData: { id: "s" },
        safe: { value: 1 },
      },
      after: { title: "خبر آزمایشی", status: "DRAFT" },
      mutate: async ({ auditId, entityId: targetId }) => {
        auditIds.push(auditId);
        const doc = await News.create(
          newsDoc({
            _id: targetId,
            lastAuditId: auditId,
            appliedAuditIds: [auditId],
            title: "خبر آزمایشی",
          }),
        );
        newsIds.push(doc._id);
        return doc;
      },
    });

    expect(outcome.auditStatus).toBe("COMMITTED");
    expect(outcome.auditId).toMatch(/^[0-9a-f]{24}$/);

    const log = await AuditLog.findOne({ auditId: new Types.ObjectId(outcome.auditId) }).lean<{
      status: string;
      committedAt: Date | null;
      beforeData: unknown;
    } | null>();
    expect(log?.status).toBe("COMMITTED");
    expect(log?.committedAt).toBeInstanceOf(Date);
    const beforeText = JSON.stringify(log?.beforeData);
    expect(beforeText).not.toContain("should-never-be-stored");
    expect(beforeText).not.toContain("passwordHash");
    expect(beforeText).not.toContain("sessionData");
    expect(beforeText).toContain('"safe":{"value":1}');

    const doc = await News.findById(entityId).select("lastAuditId appliedAuditIds").lean<{
      lastAuditId: Types.ObjectId;
      appliedAuditIds: Types.ObjectId[];
    } | null>();
    expect(String(doc?.lastAuditId)).toBe(outcome.auditId);
    expect((doc?.appliedAuditIds ?? []).map(String)).toContain(outcome.auditId);

    // commit دوباره idempotent است
    expect(await commitAudit(outcome.auditId)).toBe(true);
  });

  it("قطع پس از تغییر سند و پیش از commit: Recovery با lastAuditId/appliedAuditIds آن را COMMITTED می‌کند", async () => {
    const entityId = new Types.ObjectId();
    entityIds.push(entityId);
    const pending = await beginPendingAudit({
      actorId,
      action: "UPDATE",
      entityType: "News",
      entityId,
      description: "ویرایش با قطع برنامه",
      before: { title: "قدیمی" },
      after: { title: "جدید" },
    });
    auditIds.push(pending.auditId);

    const doc = await News.create(
      newsDoc({
        _id: entityId,
        title: "جدید",
        lastAuditId: pending.auditId,
        appliedAuditIds: [pending.auditId],
      }),
    );
    newsIds.push(doc._id);

    const result = await recoverPendingAudits({
      entityId: entityId.toString(),
      minAgeMs: 0,
      now: new Date(Date.now() + 1000),
    });
    expect(result).toEqual({ inspected: 1, recovered: 1, failed: 0, skipped: 0 });

    const log = await AuditLog.findOne({ auditId: pending.auditId }).lean<{
      status: string;
      recoveredAt: Date | null;
      committedAt: Date | null;
    } | null>();
    expect(log?.status).toBe("COMMITTED");
    expect(log?.recoveredAt).toBeInstanceOf(Date);
    expect(log?.committedAt).toBeInstanceOf(Date);
  });

  it("قطع پیش از تغییر سند: Recovery رکورد را FAILED می‌کند", async () => {
    const entityId = new Types.ObjectId();
    entityIds.push(entityId);
    const pending = await beginPendingAudit({
      actorId,
      action: "UPDATE",
      entityType: "News",
      entityId,
      description: "ویرایشی که هرگز اعمال نشد",
      before: { title: "قدیمی" },
      after: { title: "جدید" },
    });
    auditIds.push(pending.auditId);

    const result = await recoverPendingAudits({
      entityId: entityId.toString(),
      minAgeMs: 0,
      now: new Date(Date.now() + 1000),
    });
    expect(result).toEqual({ inspected: 1, recovered: 0, failed: 1, skipped: 0 });

    const log = await AuditLog.findOne({ auditId: pending.auditId }).lean<{
      status: string;
      recoveredAt: Date | null;
      lastError: string | null;
    } | null>();
    expect(log?.status).toBe("FAILED");
    expect(log?.recoveredAt).toBeInstanceOf(Date);
    expect(log?.lastError).toBeTruthy();
  });

  it("تشخیص بازیابی فقط بر اساس auditId سند است، نه مقایسه before/after", async () => {
    const entityId = new Types.ObjectId();
    entityIds.push(entityId);
    const doc = await News.create(newsDoc({ _id: entityId, title: "عنوان بدون تغییر" }));
    newsIds.push(doc._id);

    // لاگ می‌گوید عنوان عوض شده، اما سند هیچ auditIdای از این عملیات ندارد.
    const pending = await beginPendingAudit({
      actorId,
      action: "UPDATE",
      entityType: "News",
      entityId,
      description: "تغییر ادعایی بدون اثر",
      before: { title: "عنوان بدون تغییر" },
      after: { title: "عنوان عوض‌شده" },
    });
    auditIds.push(pending.auditId);

    const result = await recoverPendingAudits({
      entityId: entityId.toString(),
      minAgeMs: 0,
      now: new Date(Date.now() + 1000),
    });
    expect(result.failed).toBe(1);
    const log = await AuditLog.findOne({ auditId: pending.auditId }).select("status").lean<{ status: string } | null>();
    expect(log?.status).toBe("FAILED");
    const reloaded = await News.findById(entityId).select("title lastAuditId").lean<{ title: string; lastAuditId: unknown } | null>();
    expect(reloaded?.title).toBe("عنوان بدون تغییر");
    expect(reloaded?.lastAuditId).toBeNull();
  });

  it("شکست mutate: خطا پرتاب می‌شود و لاگ FAILED می‌شود", async () => {
    const entityId = new Types.ObjectId();
    entityIds.push(entityId);
    let capturedAuditId: Types.ObjectId | null = null;

    await expect(
      runAuditedWrite({
        actorId,
        action: "CREATE",
        entityType: "News",
        entityId,
        description: "عملیات شکست‌خورده",
        mutate: async ({ auditId }) => {
          capturedAuditId = auditId;
          auditIds.push(auditId);
          throw new Error("boom");
        },
      }),
    ).rejects.toThrow("boom");

    expect(capturedAuditId).not.toBeNull();
    const log = await AuditLog.findOne({ auditId: capturedAuditId }).lean<{ status: string; lastError: string | null } | null>();
    expect(log?.status).toBe("FAILED");
    expect(log?.lastError).toContain("boom");
    expect(await News.exists({ _id: entityId })).toBeFalsy();
  });

  it("Recovery لاگ‌های تازه‌تر از پنجره minAge را دست نمی‌زند", async () => {
    const entityId = new Types.ObjectId();
    entityIds.push(entityId);
    const pending = await beginPendingAudit({
      actorId,
      action: "UPDATE",
      entityType: "News",
      entityId,
      description: "در انتظار پنجره زمانی",
    });
    auditIds.push(pending.auditId);
    const log = await AuditLog.findOne({ auditId: pending.auditId }).select("createdAt").lean<{ createdAt: Date } | null>();
    const soon = new Date((log?.createdAt?.getTime() ?? Date.now()) + 10_000);

    const early = await recoverPendingAudits({ entityId: entityId.toString(), minAgeMs: 30_000, now: soon });
    expect(early.inspected).toBe(0);
    const stillPending = await AuditLog.findOne({ auditId: pending.auditId }).select("status").lean<{ status: string } | null>();
    expect(stillPending?.status).toBe("PENDING");
  });

  it("auditId در مجموعه یکتاست", async () => {
    const first = new Types.ObjectId();
    const second = new Types.ObjectId();
    auditIds.push(first);
    await AuditLog.create({
      _id: first,
      auditId: first,
      actorId,
      action: "UPDATE",
      entityType: "News",
      entityId: new Types.ObjectId(),
      description: "یکتا ۱",
    });
    await expect(
      AuditLog.create({
        _id: second,
        auditId: first,
        actorId,
        action: "UPDATE",
        entityType: "News",
        entityId: new Types.ObjectId(),
        description: "تکراری",
      }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("AuditLog در سطح مدل غیرقابل ویرایش/حذف است و فقط فیلدهای وضعیت قابل تغییرند", async () => {
    const auditId = new Types.ObjectId();
    auditIds.push(auditId);
    await beginPendingAudit({
      actorId,
      action: "UPDATE",
      entityType: "News",
      entityId: new Types.ObjectId(),
      description: "سند فقط‌افزودنی",
    });
    const log = await AuditLog.findOne({ status: "PENDING", actorId }).sort({ createdAt: -1 }).select("_id").lean<{ _id: Types.ObjectId } | null>();
    expect(log).toBeTruthy();

    await expect(AuditLog.updateOne({ _id: log!._id }, { $set: { description: "hacked" } })).rejects.toBeInstanceOf(AuditLogImmutableError);
    await expect(AuditLog.updateOne({ _id: log!._id }, { $unset: { description: 1 } })).rejects.toBeInstanceOf(AuditLogImmutableError);
    await expect(AuditLog.deleteOne({ _id: log!._id })).rejects.toBeInstanceOf(AuditLogImmutableError);
    await expect(AuditLog.deleteMany({})).rejects.toBeInstanceOf(AuditLogImmutableError);
    await expect(AuditLog.updateMany({}, { $set: { status: "FAILED" } })).rejects.toBeInstanceOf(AuditLogImmutableError);
    await expect(AuditLog.findOneAndUpdate({ _id: log!._id }, { $set: { description: "x" } })).rejects.toBeInstanceOf(AuditLogImmutableError);
    await expect(AuditLog.findOneAndDelete({ _id: log!._id })).rejects.toBeInstanceOf(AuditLogImmutableError);
    await expect(AuditLog.replaceOne({ _id: log!._id }, { description: "x" })).rejects.toBeInstanceOf(AuditLogImmutableError);

    // به‌روزرسانی مجاز وضعیت (همان کاری که commit/recovery انجام می‌دهد) کار می‌کند.
    const res = await AuditLog.updateOne(
      { _id: log!._id, status: "PENDING" },
      { $set: { status: "FAILED", lastError: "تست" }, $inc: { attempts: 1 } },
    );
    expect(res.modifiedCount).toBe(1);
    const after = await AuditLog.findById(log!._id).select("description status").lean<{ description: string; status: string } | null>();
    expect(after?.description).toBe("سند فقط‌افزودنی");
    expect(after?.status).toBe("FAILED");
  });
});
