/**
 * قواعد نمایش عمومی اطلاعیه‌ها و رویدادها.
 * - فقط محتوای منتشرشده، حذف‌نشده و با تاریخ انتشار گذشته.
 * - اطلاعیه با expiresAt گذشته (یا مساوی اکنون) از سایت عمومی برداشته می‌شود.
 */
export function publicAnnouncementWhere(now: Date = new Date()) {
  return {
    status: "PUBLISHED" as const,
    deletedAt: null,
    publishedAt: { $lte: now },
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
  };
}

export function publicEventWhere(now: Date = new Date()) {
  return {
    status: "PUBLISHED" as const,
    deletedAt: null,
    publishedAt: { $lte: now },
  };
}

/** بررسی هم‌ارز در حافظه برای اطلاعیه (برای رندر/آزمون بدون وابستگی به MongoDB). */
export function isAnnouncementPublic(
  announcement: { status?: string; deletedAt?: Date | null; publishedAt?: Date | null; expiresAt?: Date | null },
  now: Date = new Date(),
): boolean {
  if (announcement.status !== "PUBLISHED") return false;
  if (announcement.deletedAt) return false;
  if (announcement.publishedAt && announcement.publishedAt.getTime() > now.getTime()) return false;
  if (announcement.expiresAt && announcement.expiresAt.getTime() <= now.getTime()) return false;
  return true;
}
