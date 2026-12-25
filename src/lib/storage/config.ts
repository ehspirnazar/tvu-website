import path from "node:path";
import type { MediaMimeType } from "@/models/enums";
import { MAX_MEDIA_BYTES } from "@/lib/utils/media";

export const MAX_UPLOAD_BYTES = MAX_MEDIA_BYTES;

export const ALLOWED_MEDIA: Record<MediaMimeType, { extension: string; label: string }> = {
  "image/jpeg": { extension: "jpg", label: "JPEG" },
  "image/png": { extension: "png", label: "PNG" },
  "image/webp": { extension: "webp", label: "WebP" },
};

/** کلید ذخیره‌سازی فقط شکل «images/<uuid>.<ext>» را دارد؛ هیچ مسیر یا کاراکتر دلخواهی پذیرفته نمی‌شود. */
export const STORAGE_KEY_REGEX = /^images\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

export function getDefaultStorageRoot(): string {
  const configured = process.env.MEDIA_STORAGE_DIR?.trim();
  if (configured) return path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
  return path.resolve(process.cwd(), "storage", "uploads");
}

export function mediaUrlForKey(key: string): string {
  return `/api/media/${key}`;
}
