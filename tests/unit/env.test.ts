import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EnvError, assertTestDatabaseUri, getAppMode, getMongoDbName, getMongoUri, isDemoMode } from "@/lib/env";
import { assertExpectedLocalTarget, EXPECTED_MONGO_URI } from "../../scripts/lib/load-env";

const KEYS = ["APP_MODE", "MONGODB_URI"] as const;
let saved: Record<string, string | undefined> = {};

beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
});

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

describe("APP_MODE و MONGODB_URI", () => {
  it("پیش‌فرض local است و demo شناسایی می‌شود", () => {
    delete process.env.APP_MODE;
    expect(getAppMode()).toBe("local");
    expect(isDemoMode()).toBe(false);
    process.env.APP_MODE = "DEMO";
    expect(getAppMode()).toBe("demo");
    expect(isDemoMode()).toBe(true);
    process.env.APP_MODE = "production";
    expect(() => getAppMode()).toThrowError(EnvError);
  });

  it("در حالت demo حتی با وجود MONGODB_URI اتصال مجاز نیست", () => {
    process.env.APP_MODE = "demo";
    process.env.MONGODB_URI = EXPECTED_MONGO_URI;
    expect(() => getMongoUri()).toThrowError(EnvError);
    try {
      getMongoUri();
    } catch (e) {
      expect((e as EnvError).code).toBe("DEMO_NO_DATABASE");
    }
  });

  it("در حالت local نبودن یا نامعتبر بودن MONGODB_URI را گزارش می‌کند", () => {
    process.env.APP_MODE = "local";
    delete process.env.MONGODB_URI;
    expect(() => getMongoUri()).toThrowError(/MONGODB_URI/);
    process.env.MONGODB_URI = "postgres://127.0.0.1:27017/tvu_website_v2";
    expect(() => getMongoUri()).toThrowError(/mongodb/);
    process.env.MONGODB_URI = EXPECTED_MONGO_URI;
    expect(getMongoUri()).toBe(EXPECTED_MONGO_URI);
    // DATABASE_URL قدیمی هرگز استفاده نمی‌شود
    delete process.env.MONGODB_URI;
    process.env.DATABASE_URL = "mongodb://127.0.0.1:27018/tvu?replicaSet=rs0";
    expect(() => getMongoUri()).toThrowError(/MONGODB_URI/);
    delete process.env.DATABASE_URL;
  });

  it("نام دیتابیس را از URI استخراج می‌کند", () => {
    expect(getMongoDbName(EXPECTED_MONGO_URI)).toBe("tvu_website_v2");
    expect(getMongoDbName("mongodb://127.0.0.1:27017/tvu_website_v2?retryWrites=true")).toBe("tvu_website_v2");
    expect(() => getMongoDbName("mongodb://127.0.0.1:27017")).toThrowError(EnvError);
    expect(() => getMongoDbName("not a url")).toThrowError(EnvError);
  });

  it("محافظ دیتابیس تست فقط نام‌های مختوم به _test را می‌پذیرد", () => {
    expect(assertTestDatabaseUri("mongodb://127.0.0.1:27017/tvu_website_v2_test")).toBe("tvu_website_v2_test");
    expect(() => assertTestDatabaseUri("mongodb://127.0.0.1:27017/tvu_website_v2")).toThrowError(/_test/);
    expect(() => assertTestDatabaseUri("mongodb://127.0.0.1:27017/tvu")).toThrowError(/_test/);
  });
});

describe("محافظ هدف اسکریپت‌های مدیریتی", () => {
  it("فقط standalone محلی 127.0.0.1:27017 با دیتابیس tvu_website_v2", () => {
    expect(assertExpectedLocalTarget(EXPECTED_MONGO_URI)).toBe("tvu_website_v2");
    expect(assertExpectedLocalTarget("mongodb://localhost:27017/tvu_website_v2?retryWrites=true")).toBe("tvu_website_v2");
  });

  it("پورت 27018، Replica Set، دیتابیس V1 و تست و نام دیگر را رد می‌کند", () => {
    const rejects: Array<[string, RegExp]> = [
      ["mongodb://127.0.0.1:27018/tvu_website_v2", /27017|27018/],
      ["mongodb://127.0.0.1:27017/tvu_website_v2?replicaSet=rs0", /Replica Set/],
      ["mongodb://127.0.0.1:27017/tvu", /tvu/],
      ["mongodb://127.0.0.1:27017/tvu_website_v2_test", /test database/],
      ["mongodb://127.0.0.1:27017/other_db", /tvu_website_v2/],
      ["mongodb://db.example.com:27017/tvu_website_v2", /127\.0\.0\.1/],
      ["mongodb+srv://cluster.example.com/tvu_website_v2", /mongodb\+srv|standalone/],
    ];
    for (const [uri, pattern] of rejects) {
      expect(() => assertExpectedLocalTarget(uri), uri).toThrowError(pattern);
    }
  });

  it("اجازه صریح دیتابیس تست برای تست‌ها", () => {
    expect(assertExpectedLocalTarget("mongodb://127.0.0.1:27017/tvu_website_v2_test", { allowTestDatabase: true })).toBe("tvu_website_v2_test");
  });
});
