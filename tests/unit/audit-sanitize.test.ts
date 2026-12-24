import { describe, expect, it } from "vitest";
import { Types } from "mongoose";
import { safeAuditError, sanitizeForAudit } from "@/lib/audit/sanitize";
import { newsSnapshot } from "@/lib/audit/snapshot";

describe("پاک‌سازی داده AuditLog", () => {
  it("فیلدهای حساس را در هر عمقی حذف می‌کند", () => {
    const result = sanitizeForAudit({
      username: "admin",
      passwordHash: "$argon2id$secret",
      password: "plain-password",
      tokenVersion: 3,
      accessToken: "abc",
      refreshToken: "def",
      sessionId: "session-1",
      sessionData: { id: "x" },
      cookie: "authjs.session-token=...",
      authorization: "Bearer xyz",
      credentials: { password: "x" },
      profile: {
        email: "a@example.com",
        passwordHash: "nested-hash",
        tokens: ["t1", "t2"],
        safe: "ok",
      },
      items: [{ secretKey: "s", title: "خبر" }],
    }) as Record<string, unknown>;

    expect(result.username).toBe("admin");
    expect(result.profile).toEqual({ email: "a@example.com", safe: "ok" });
    expect(result.items).toEqual([{ title: "خبر" }]);
    const serialized = JSON.stringify(result);
    for (const forbidden of ["passwordHash", "plain-password", "argon2id", "accessToken", "refreshToken", "sessionId", "cookie", "authorization", "secretKey", "nested-hash"]) {
      expect(serialized).not.toContain(forbidden);
    }
  });

  it("ObjectId، Date، مقادیر غیرقابل‌ذخیره و طول‌های بزرگ را مدیریت می‌کند", () => {
    const oid = new Types.ObjectId();
    const long = "x".repeat(6000);
    const result = sanitizeForAudit({
      id: oid,
      date: new Date("2026-01-02T03:04:05.000Z"),
      invalidDate: new Date(Number.NaN),
      nan: Number.NaN,
      inf: Number.POSITIVE_INFINITY,
      big: BigInt(10),
      fn: () => 1,
      sym: Symbol("s"),
      long,
      nested: { toObject: () => ({ passwordHash: "hidden", ok: 1 }) },
    }) as Record<string, unknown>;

    expect(result.id).toBe(oid.toString());
    expect(result.date).toBe("2026-01-02T03:04:05.000Z");
    expect(result.invalidDate).toBeNull();
    expect(result.nan).toBeNull();
    expect(result.inf).toBeNull();
    expect(result.big).toBe("10");
    // توابع/سمبل‌های داخل شیء ذخیره نمی‌شوند
    expect("fn" in result).toBe(false);
    expect(result.sym).toBe("[unserializable]");
    expect(sanitizeForAudit(() => 1)).toBe("[unserializable]");
    expect(sanitizeForAudit(Symbol("s"))).toBe("[unserializable]");
    expect(String(result.long).length).toBeLessThan(5010);
    expect(result.nested).toEqual({ ok: 1 });
    expect(sanitizeForAudit(undefined)).toBeNull();
    expect(sanitizeForAudit("short")).toBe("short");
  });

  it("عمق و اندازه آرایه/شیء را محدود می‌کند", () => {
    let deep: unknown = "leaf";
    for (let i = 0; i < 10; i++) deep = { level: deep };
    expect(JSON.stringify(sanitizeForAudit(deep))).toContain("[truncated]");

    const bigArray = sanitizeForAudit(Array.from({ length: 150 }, (_, i) => i)) as unknown[];
    expect(bigArray).toHaveLength(101);
    expect(bigArray[100]).toBe("[truncated]");
  });

  it("پیام خطای امن برمی‌گرداند", () => {
    expect(safeAuditError(new Error("boom"))).toBe("Error: boom");
    expect(safeAuditError("x")).toBe("UnknownError");
    expect(safeAuditError(new Error("y".repeat(2000))).length).toBeLessThanOrEqual(800);
  });
});

describe("خلاصه خبر برای AuditLog", () => {
  it("متن کامل را ذخیره نمی‌کند و طول و هش قطعی می‌دهد", () => {
    const base = {
      title: "عنوان",
      slug: "slug",
      excerpt: "خلاصه",
      content: "محرمانه یا طولانی",
      image: null,
      publisher: "روابط عمومی",
      status: "PUBLISHED" as const,
      isFeatured: true,
      categoryId: new Types.ObjectId(),
      publishedAt: new Date("2026-02-01T00:00:00.000Z"),
      deletedAt: null,
    };
    const a = newsSnapshot(base);
    const b = newsSnapshot(base);
    expect(a).toEqual(b);
    expect(a.contentLength).toBe(base.content.length);
    expect(String(a.contentHash)).toHaveLength(16);
    expect(JSON.stringify(a)).not.toContain(base.content);
    expect(a.publishedAt).toBe("2026-02-01T00:00:00.000Z");
    expect(a.deletedAt).toBeNull();
    const c = newsSnapshot({ ...base, content: "متن دیگر" });
    expect(c.contentHash).not.toBe(a.contentHash);
  });
});
