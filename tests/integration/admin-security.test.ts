import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connectDB, disconnectDB } from "@/lib/db/mongoose";
import { getMongoDbName, isTestDatabaseName } from "@/lib/env";
import { AdminUser } from "@/models";

const TEST_DB = (() => {
  try {
    return getMongoDbName(process.env.MONGODB_URI ?? "");
  } catch {
    return "";
  }
})();
if (!isTestDatabaseName(TEST_DB)) {
  throw new Error(`آزمون یکپارچه فقط روی دیتابیس _test اجرا می‌شود؛ مقدار فعلی «${TEST_DB}» رد شد.`);
}

const suffix = Math.random().toString(36).slice(2, 8);
const prefix = `sec-${suffix}`;

beforeAll(async () => {
  await connectDB();
  await AdminUser.createIndexes();
});

afterAll(async () => {
  try {
    await AdminUser.deleteMany({ username: new RegExp(`^${prefix}`) });
  } finally {
    await disconnectDB();
  }
});

describe("مدل AdminUser", () => {
  it("فقط یک SUPER_ADMIN در کل مجموعه مجاز است (ایندکس یکتای جزئی)", async () => {
    const first = await AdminUser.create({
      username: `${prefix}-super1`,
      email: `${prefix}-super1@example.com`,
      passwordHash: "hash-1",
      role: "SUPER_ADMIN",
      permissions: [],
    });
    expect(first.role).toBe("SUPER_ADMIN");

    await expect(
      AdminUser.create({
        username: `${prefix}-super2`,
        email: `${prefix}-super2@example.com`,
        passwordHash: "hash-2",
        role: "SUPER_ADMIN",
        permissions: [],
      }),
    ).rejects.toMatchObject({ code: 11000 });

    // چند ADMIN مجازند
    await AdminUser.create([
      { username: `${prefix}-admin1`, email: `${prefix}-admin1@example.com`, passwordHash: "h", role: "ADMIN", permissions: ["MANAGE_NEWS"] },
      { username: `${prefix}-admin2`, email: `${prefix}-admin2@example.com`, passwordHash: "h", role: "ADMIN", permissions: [] },
    ]);
  });

  it("passwordHash به‌صورت پیش‌فرض در کوئری و خروجی JSON افشا نمی‌شود", async () => {
    const user = await AdminUser.create({
      username: `${prefix}-author`,
      email: `${prefix}-author@example.com`,
      passwordHash: "secret-hash-value",
      role: "AUTHOR",
    });
    const plain = await AdminUser.findById(user._id).lean<Record<string, unknown> | null>();
    expect(plain).toBeTruthy();
    expect(plain?.passwordHash).toBeUndefined();

    const withHash = await AdminUser.findById(user._id).select("+passwordHash").lean<{ passwordHash?: string } | null>();
    expect(withHash?.passwordHash).toBe("secret-hash-value");

    const json = JSON.parse(JSON.stringify(user.toJSON())) as Record<string, unknown>;
    expect(json.id).toBe(user._id.toString());
    expect(json.passwordHash).toBeUndefined();
    expect(json._id).toBeUndefined();
  });

  it("مقادیر پیش‌فرض نقش/وضعیت/تغییر رمز اجباری را تنظیم می‌کند", async () => {
    const user = await AdminUser.create({
      username: `${prefix}-defaults`,
      email: `${prefix}-defaults@example.com`,
      passwordHash: "h",
      role: "AUTHOR",
    });
    expect(user.isActive).toBe(true);
    expect(user.mustChangePassword).toBe(true);
    expect(user.tokenVersion).toBe(0);
    expect(user.permissions).toEqual([]);
    expect(user.role).toBe("AUTHOR");
  });
});
