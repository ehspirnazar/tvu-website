import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { EnvError, getMongoDbName, getMongoUri } from "../../src/lib/env";

export const LOCAL_ENV_PATH = path.resolve(process.cwd(), ".env.local");
export const EXPECTED_DB_NAME = "tvu_website_v2";
export const EXPECTED_MONGO_URI = "mongodb://127.0.0.1:27017/tvu_website_v2";

export type LocalEnvResult = { created: boolean; path: string };

/**
 * ساخت .env.local فقط در صورت نبودن فایل.
 * اگر فایل از قبل وجود داشته باشد، هرگز بازنویسی یا ویرایش نمی‌شود.
 */
export function ensureLocalEnvFile(): LocalEnvResult {
  if (existsSync(LOCAL_ENV_PATH)) return { created: false, path: LOCAL_ENV_PATH };
  const contents = [
    "# این فایل فقط یک بار توسط npm run setup ساخته شده است.",
    "# مقادیر موجود در این فایل هرگز به‌صورت خودکار بازنویسی نمی‌شوند.",
    "APP_MODE=local",
    `MONGODB_URI=${EXPECTED_MONGO_URI}`,
    `AUTH_SECRET=${randomBytes(32).toString("hex")}`,
    "AUTH_URL=http://localhost:3000",
    "AUTH_TRUST_HOST=true",
    "NEXT_PUBLIC_SITE_URL=http://localhost:3000",
    "MEDIA_STORAGE_DIR=./storage/uploads",
    "",
  ].join("\n");
  try {
    writeFileSync(LOCAL_ENV_PATH, contents, { encoding: "utf8", flag: "wx", mode: 0o600 });
    return { created: true, path: LOCAL_ENV_PATH };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "EEXIST") return { created: false, path: LOCAL_ENV_PATH };
    throw err;
  }
}

/** بارگذاری متغیرهای محیطی با همان ترتیب Next.js (.env سپس .env.local و اولویت با مقادیر موجود محیط). */
export function loadProjectEnv(): void {
  loadEnvConfig(
    process.cwd(),
    false,
    {
      info: () => {},
      error: (...args: unknown[]) => console.error(...args),
    },
    true,
  );
}

export type TargetCheckOptions = {
  allowTestDatabase?: boolean;
};

/**
 * محافظ ایمنی اسکریپت‌های مدیریتی:
 * فقط MongoDB مستقل روی 127.0.0.1:27017 و دیتابیس tvu_website_v2؛
 * هرگز Replica Set، پورت قدیمی 27018 یا دیتابیس V1 (tvu) و دیتابیس تست.
 */
export function assertExpectedLocalTarget(uri: string, options: TargetCheckOptions = {}): string {
  const dbName = getMongoDbName(uri);
  if (/[?#]/.test(dbName) || dbName.includes("/")) {
    throw new EnvError("Invalid database name in MONGODB_URI.", "MONGODB_DB_INVALID");
  }
  let parsed: URL;
  try {
    parsed = new URL(uri);
  } catch {
    throw new EnvError("Invalid MONGODB_URI format.", "MONGODB_URI_INVALID");
  }
  if (parsed.protocol !== "mongodb:") {
    throw new EnvError("MONGODB_URI must point to a standalone MongoDB instance (mongodb://); mongodb+srv is not allowed.", "MONGODB_NOT_STANDALONE");
  }
  const host = parsed.hostname.toLowerCase();
  if (host !== "127.0.0.1" && host !== "localhost") {
    throw new EnvError("In V2, local connections must target 127.0.0.1.", "MONGODB_HOST_INVALID");
  }
  const port = parsed.port || "27017";
  if (port !== "27017") {
    throw new EnvError(
      `MONGODB_URI port must be 27017 (current port: ${port}). Legacy port 27018 belongs to V1 and must not be used.`,
      "MONGODB_PORT_INVALID",
    );
  }
  if (parsed.searchParams.has("replicaSet")) {
    throw new EnvError("Replica Set is not allowed in V2 architecture; MONGODB_URI must point to a standalone MongoDB instance.", "MONGODB_REPLICA_SET");
  }
  if (dbName === "tvu") {
    throw new EnvError("Connecting to the legacy V1 database (tvu) is not allowed in V2 scripts.", "MONGODB_LEGACY_DB");
  }
  if (!options.allowTestDatabase && /_test$/i.test(dbName)) {
    throw new EnvError("setup/doctor/seed scripts cannot run against a test database.", "MONGODB_TEST_DB");
  }
  const expectedName = options.allowTestDatabase && dbName === `${EXPECTED_DB_NAME}_test` ? dbName : EXPECTED_DB_NAME;
  if (dbName !== expectedName) {
    throw new EnvError(
      `Database name must be "${EXPECTED_DB_NAME}" (current value: "${dbName}").`,
      "MONGODB_DB_NAME_INVALID",
    );
  }
  return dbName;
}

export function getValidatedMongoUri(): string {
  try {
    const uri = getMongoUri();
    assertExpectedLocalTarget(uri);
    return uri;
  } catch (err) {
    if (err instanceof EnvError) throw new Error(err.message);
    throw err;
  }
}
