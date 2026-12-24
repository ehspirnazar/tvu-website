import "server-only";
import mongoose from "mongoose";
import { getAppMode, getMongoDbName, getMongoUri } from "../env";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as unknown as { __tvuMongoose?: MongooseCache };

const cache: MongooseCache = (globalForMongoose.__tvuMongoose ??= { conn: null, promise: null });

export class DemoModeDatabaseError extends Error {
  code = "DEMO_NO_DATABASE";
  constructor() {
    super("اتصال به MongoDB در حالت demo غیرفعال است.");
    this.name = "DemoModeDatabaseError";
  }
}

export class DatabaseConnectionError extends Error {
  code = "DB_CONNECTION_FAILED";
  constructor(cause: unknown) {
    super(
      "اتصال به MongoDB برقرار نشد. در حالت local مطمئن شوید سرویس MongoDB روی نشانی MONGODB_URI در حال اجراست.",
      { cause },
    );
    this.name = "DatabaseConnectionError";
  }
}

if (!mongoose.connection.listeners("error").length) {
  mongoose.connection.on("error", (err) => {
    // فقط پیام امن؛ جزئیات اتصال یا رمزها لاگ نمی‌شوند.
    console.error("[db] MongoDB connection error:", err instanceof Error ? err.message : "unknown");
  });
}

/**
 * اتصال Singleton و Lazy به MongoDB.
 * - در حالت demo هیچ اتصالی برقرار نمی‌شود.
 * - bufferCommands خاموش است تا کوئری‌ها در نبود اتصال بی‌صدا معطل نمانند.
 */
export async function connectDB(uriOverride?: string): Promise<typeof mongoose> {
  if (getAppMode() === "demo" && !uriOverride) {
    throw new DemoModeDatabaseError();
  }
  if (cache.conn && mongoose.connection.readyState === 1) return cache.conn;
  if (cache.promise) return cache.promise;

  const uri = uriOverride ?? getMongoUri();
  // اعتبارسنجی زودهنگام نام دیتابیس؛ فقط برای گزارش‌های امن استفاده می‌شود.
  getMongoDbName(uri);

  cache.promise = mongoose
    .connect(uri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5_000,
      connectTimeoutMS: 5_000,
      maxPoolSize: 10,
      retryWrites: true,
    })
    .then((instance) => {
      cache.conn = instance;
      return instance;
    })
    .catch((err: unknown) => {
      cache.promise = null;
      cache.conn = null;
      throw new DatabaseConnectionError(err);
    });

  return cache.promise;
}

export async function disconnectDB(): Promise<void> {
  cache.promise = null;
  cache.conn = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

/** تست‌ها فقط: پاک‌کردن cache بدون دست‌زدن به اتصال فعال. */
export function resetMongooseCacheForTests(): void {
  cache.conn = null;
  cache.promise = null;
}
