/** پاک‌سازی داده‌های AuditLog: حذف فیلدهای محرمانه و تبدیل مقادیر غیرقابل‌ذخیره به JSON امن. */

const SENSITIVE_KEY = /(pass(word|wd)?|secret|token|session|cookie|authorization|credential)/i;
const MAX_DEPTH = 6;
const MAX_ARRAY = 100;
const MAX_KEYS = 100;
const MAX_STRING = 5000;

function isObjectIdLike(value: object): value is { toHexString: () => string; _bsontype: string } {
  return (
    "_bsontype" in value &&
    (value as { _bsontype?: unknown })._bsontype === "ObjectId" &&
    typeof (value as { toHexString?: unknown }).toHexString === "function"
  );
}

function sanitizeValue(value: unknown, depth: number): unknown {
  if (value === null) return null;
  if (value === undefined) return null;
  if (typeof value === "string") return value.length > MAX_STRING ? `${value.slice(0, MAX_STRING)}…` : value;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean") return value;
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "function" || typeof value === "symbol") return "[unserializable]";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  if (depth >= MAX_DEPTH) return "[truncated]";
  if (Array.isArray(value)) {
    const items = value.slice(0, MAX_ARRAY).map((item) => sanitizeValue(item, depth + 1));
    if (value.length > MAX_ARRAY) items.push("[truncated]");
    return items;
  }
  if (typeof value === "object") {
    if (isObjectIdLike(value)) return value.toHexString();
    // اسناد Mongoose را به شیء ساده تبدیل می‌کنیم.
    const maybeDoc = value as { toObject?: () => unknown };
    if (typeof maybeDoc.toObject === "function") {
      return sanitizeValue(maybeDoc.toObject(), depth);
    }
    const source = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    let count = 0;
    for (const key of Object.keys(source)) {
      if (SENSITIVE_KEY.test(key)) continue;
      if (count >= MAX_KEYS) {
        out._truncated = true;
        break;
      }
      const v = source[key];
      if (typeof v === "function") continue;
      out[key] = sanitizeValue(v, depth + 1);
      count++;
    }
    return out;
  }
  return null;
}

/** هر داده‌ای را به ساختار امن برای beforeData/afterData تبدیل می‌کند؛ کلیدهای محرمانه حذف می‌شوند. */
export function sanitizeForAudit(value: unknown): unknown {
  return sanitizeValue(value, 0);
}

/** پیام خطای کوتاه و بدون افشای جزئیات حساس برای lastError. */
export function safeAuditError(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}`.slice(0, 800);
  return "UnknownError";
}
