/** متغیرهای محیطی مشترک بین برنامه، اسکریپت‌ها و تست‌ها (بدون وابستگی به Next). */

export type AppMode = "local" | "demo";

export class EnvError extends Error {
  code: string;
  constructor(message: string, code = "ENV_INVALID") {
    super(message);
    this.name = "EnvError";
    this.code = code;
  }
}

export function getAppMode(): AppMode {
  const raw = process.env.APP_MODE?.trim().toLowerCase();
  if (!raw || raw === "local") return "local";
  if (raw === "demo") return "demo";
  throw new EnvError(`Invalid APP_MODE value ("${raw}"). Only "local" or "demo" is allowed.`, "APP_MODE_INVALID");
}

export function isDemoMode(): boolean {
  return getAppMode() === "demo";
}

export function getMongoUri(): string {
  if (getAppMode() === "demo") {
    throw new EnvError("MongoDB connections are not allowed in demo mode; MONGODB_URI is not required.", "DEMO_NO_DATABASE");
  }
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new EnvError(
      "The MONGODB_URI environment variable is not set. Create .env.local or run npm run setup.",
      "MONGODB_URI_MISSING",
    );
  }
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new EnvError("MONGODB_URI must start with mongodb:// or mongodb+srv://.", "MONGODB_URI_INVALID");
  }
  return uri;
}

/** نام دیتابیس را از Connection String استخراج می‌کند (بدون پارامترهای query). */
export function getMongoDbName(uri: string): string {
  let parsed: URL;
  try {
    parsed = new URL(uri);
  } catch {
    throw new EnvError("Invalid MONGODB_URI format.", "MONGODB_URI_INVALID");
  }
  const name = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
  if (!name || name.includes("/")) {
    throw new EnvError("Database name is not specified in MONGODB_URI (for example .../tvu_website_v2).", "MONGODB_DB_MISSING");
  }
  return name;
}

export function isTestDatabaseName(name: string): boolean {
  return /_test$/i.test(name);
}

/** محافظ تست‌ها: هر آزمون یکپارچه فقط روی دیتابیس مستقل با پسوند _test مجاز است. */
export function assertTestDatabaseUri(uri: string): string {
  const name = getMongoDbName(uri);
  if (!isTestDatabaseName(name)) {
    throw new Error(`Test database name must end with _test; current value "${name}" was rejected to protect real data.`);
  }
  return name;
}
