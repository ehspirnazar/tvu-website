const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

/** شناسه‌های MongoDB به‌صورت رشته ۲۴ رقمی هگز (ObjectId) نمایش داده می‌شوند. */
export function isObjectId(value: unknown): value is string {
  return typeof value === "string" && OBJECT_ID_REGEX.test(value);
}
