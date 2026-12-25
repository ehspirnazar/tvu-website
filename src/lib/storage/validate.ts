import { ALLOWED_MEDIA, MAX_UPLOAD_BYTES } from "./config";
import type { MediaMimeType } from "@/models/enums";

export class MediaValidationError extends Error {
  code: string;
  constructor(message: string, code = "MEDIA_INVALID") {
    super(message);
    this.name = "MediaValidationError";
    this.code = code;
  }
}

/** تشخیص نوع واقعی فایل فقط از روی امضای بایت‌ها (Magic Bytes)، نه پسوند یا هدر کلاینت. */
export function sniffImageMime(bytes: Uint8Array): MediaMimeType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export function sanitizeOriginalName(name: string | undefined): string {
  const raw = (name ?? "").split(/[\\/]/).pop() ?? "";
  const cleaned = raw.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return (cleaned || "image").slice(0, 200);
}

export type ValidatedMedia = {
  bytes: Uint8Array;
  mimeType: MediaMimeType;
  extension: string;
  originalName: string;
  size: number;
};

export function validateMediaUpload(input: {
  bytes: Uint8Array;
  declaredMimeType?: string | null;
  originalName?: string;
}): ValidatedMedia {
  const { bytes } = input;
  if (!bytes || bytes.byteLength === 0) {
    throw new MediaValidationError("فایل انتخاب‌شده خالی است.", "MEDIA_EMPTY");
  }
  if (bytes.byteLength > MAX_UPLOAD_BYTES) {
    throw new MediaValidationError("حجم فایل بیشتر از حد مجاز (۵ مگابایت) است.", "MEDIA_TOO_LARGE");
  }
  const sniffed = sniffImageMime(bytes);
  if (!sniffed) {
    throw new MediaValidationError("فقط تصاویر JPEG، PNG و WebP مجاز هستند.", "MEDIA_UNSUPPORTED_TYPE");
  }
  const declared = input.declaredMimeType?.trim().toLowerCase();
  if (declared && declared !== sniffed) {
    throw new MediaValidationError("نوع اعلام‌شده فایل با محتوای واقعی آن مطابقت ندارد.", "MEDIA_MIME_MISMATCH");
  }
  return {
    bytes,
    mimeType: sniffed,
    extension: ALLOWED_MEDIA[sniffed].extension,
    originalName: sanitizeOriginalName(input.originalName),
    size: bytes.byteLength,
  };
}
