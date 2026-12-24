/** فرار دادن کاراکترهای ویژه عبارت باقاعده برای جست‌وجوی امن کاربر. */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
