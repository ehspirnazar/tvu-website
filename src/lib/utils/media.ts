import type { MediaMimeType } from "@/models/enums";
import { toFa } from "./persian";

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
export const MEDIA_ACCEPT = "image/jpeg,image/png,image/webp";

export const MEDIA_MIME_LABELS: Record<MediaMimeType, string> = {
  "image/jpeg": "JPEG",
  "image/png": "PNG",
  "image/webp": "WebP",
};

function faDecimal(value: number, digits: number): string {
  return toFa(value.toFixed(digits).replace(/\.0+$/, "").replace(".", "٫"));
}

/** نمایش خوانای حجم فایل با ارقام فارسی. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${toFa(Math.round(bytes))} بایت`;
  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${faDecimal(kb, kb >= 100 ? 0 : 1)} کیلوبایت`;
  }
  return `${faDecimal(bytes / (1024 * 1024), 1)} مگابایت`;
}

/**
 * کوتاه‌سازی نام فایل از میانه (حفظ ابتدا، انتها و پسوند) برای جلوگیری از شکستن چیدمان
 * یا نمایش نام‌های بی‌معنا؛ نام کامل در title و aria-label باقی می‌ماند.
 */
export function middleTruncateFilename(name: string, maxLength = 34): string {
  if (maxLength < 8) return name.slice(0, Math.max(1, maxLength));
  if (name.length <= maxLength) return name;
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 && name.length - dot <= 10 ? name.slice(dot) : "";
  const base = ext ? name.slice(0, dot) : name;
  const budget = maxLength - ext.length - 1;
  if (budget < 2) return name.slice(0, maxLength);
  const head = Math.ceil((budget - 1) / 2);
  const tail = Math.floor((budget - 1) / 2);
  return `${base.slice(0, head)}…${base.slice(-tail)}${ext}`;
}
