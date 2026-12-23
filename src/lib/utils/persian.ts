const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** تبدیل ارقام لاتین (و عربی) به ارقام فارسی برای نمایش. */
export function toFa(value: number | string): string {
  return String(value)
    .replace(/\d/g, (d) => FA_DIGITS[Number(d)])
    .replace(/[٠-٩]/g, (d) => FA_DIGITS[d.charCodeAt(0) - 0x0660]);
}

/** تبدیل ارقام فارسی/عربی به لاتین (برای ورودی‌ها). */
export function toEn(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/** یکسان‌سازی ی/ک عربی با فارسی و حذف کاراکترهای کنترلی جهت‌دار. */
export function normalizePersian(value: string): string {
  return value
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/\r\n/g, "\n");
}

const TZ = "Asia/Tehran";

export function formatJalaliDate(date: Date | string | number, withTime = false): string {
  const d = new Date(date);
  const opts: Intl.DateTimeFormatOptions = withTime
    ? { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ }
    : { year: "numeric", month: "long", day: "numeric", timeZone: TZ };
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-arabext", opts).format(d);
}

export function jalaliYear(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-arabext", { year: "numeric", timeZone: TZ }).format(date);
}
