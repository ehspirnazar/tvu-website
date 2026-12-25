import { LocalStorageAdapter, type StorageAdapter } from "./local";

let cached: StorageAdapter | null = null;

/** آداپتور ذخیره‌سازی رسانه؛ در فاز بعد می‌توان درایور S3/ابر را بدون تغییر سرویس‌ها جایگزین کرد. */
export function getStorageAdapter(): StorageAdapter {
  if (!cached) cached = new LocalStorageAdapter();
  return cached;
}

export { LocalStorageAdapter, StorageError, MediaValidationError, assertValidStorageKey } from "./local";
export type { StorageAdapter, StorageUploadInput, StoredObject, StoredRead } from "./local";
export { validateMediaUpload, sniffImageMime, sanitizeOriginalName } from "./validate";
export { MAX_UPLOAD_BYTES, ALLOWED_MEDIA, STORAGE_KEY_REGEX, mediaUrlForKey } from "./config";
