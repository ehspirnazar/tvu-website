import {
  AdminUser,
  Announcement,
  AuditLog,
  EducationCategory,
  Event,
  LoginAttempt,
  MediaAsset,
  News,
  NewsCategory,
  Notification,
  QuickLink,
  SiteSettings,
} from "../../src/models";

export const SCRIPT_MODELS = [
  AdminUser,
  NewsCategory,
  News,
  Announcement,
  Event,
  EducationCategory,
  QuickLink,
  SiteSettings,
  AuditLog,
  Notification,
  MediaAsset,
  LoginAttempt,
] as const;

/**
 * ساخت Indexهای تعریف‌شده در Schemaها.
 * عمداً از syncIndexes استفاده نمی‌شود چون ایندکس‌های خارج از Schema را حذف می‌کند.
 */
export async function ensureScriptIndexes(): Promise<void> {
  for (const model of SCRIPT_MODELS) {
    await model.createIndexes();
  }
}
