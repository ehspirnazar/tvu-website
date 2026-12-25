/** تبدیل مقدار ISO/Date به قالب ورودی datetime-local (بر اساس منطقه زمانی مرورگر). */
export function toLocalInput(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** تبدیل مقدار datetime-local به ISO برای ارسال به سرور؛ مقدار خالی/نامعتبر دست‌نخورده برمی‌گردد تا اعتبارسنجی سرور آن را رد کند. */
export function localInputToIso(value: string): string {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toISOString();
}
