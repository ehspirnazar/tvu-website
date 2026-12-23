import { normalizePersian, toEn } from "./persian";

export const SLUG_REGEX = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u;

/** ساخت slug با حفظ حروف فارسی و لاتین؛ فاصله و نیم‌فاصله به خط تیره تبدیل می‌شود. */
export function slugify(input: string): string {
  return toEn(normalizePersian(input))
    .toLowerCase()
    .replace(/[\u200c\s_]+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)
    .replace(/-$/g, "");
}

export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
