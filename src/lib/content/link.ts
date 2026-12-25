/** نرمال‌سازی و اعتبارسنجی نشانی پیوند ورودی کاربر در ویرایشگر (بدون HTML یا اسکیم خطرناک). */
export function normalizeLinkHref(input: string): string | null {
  const raw = input.trim();
  if (!raw || raw.length > 500 || /\s/.test(raw)) return null;
  if (raw.startsWith("//")) return null;
  if (raw.startsWith("/") || raw.startsWith("#")) return raw;
  if (/^(https?:|mailto:|tel:)/i.test(raw)) {
    if (/^https?:\/\//i.test(raw)) {
      try {
        const url = new URL(raw);
        return url.protocol === "http:" || url.protocol === "https:" ? raw : null;
      } catch {
        return null;
      }
    }
    return raw;
  }
  if (/^[\w-]+(?:\.[\w-]+)+(?:[/?#].*)?$/i.test(raw)) return `https://${raw}`;
  return null;
}
