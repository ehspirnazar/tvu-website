import "server-only";
import { connectDB } from "./mongoose";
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
} from "../../models";

/** مدل‌هایی که ساخت Index آن‌ها در Setup/Doctor/Seed بررسی می‌شود. */
export const INDEXED_MODELS = [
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
 * عمداً از syncIndexes استفاده نمی‌کنیم؛ syncIndexes ایندکس‌های خارج از Schema را حذف می‌کند.
 */
export async function ensureIndexes(): Promise<void> {
  await connectDB();
  for (const model of INDEXED_MODELS) {
    await model.createIndexes();
  }
}

export type ExpectedIndex = { key: Record<string, number | string>; unique: boolean; name?: string; partial?: boolean };

/** فهرست Indexهای مورد انتظار برای مقایسه فقط‌خواندنی در Doctor. */
export function getExpectedIndexes(): Record<string, ExpectedIndex[]> {
  const out: Record<string, ExpectedIndex[]> = {};
  for (const model of INDEXED_MODELS) {
    const indexes = model.schema.indexes() as Array<[Record<string, unknown>, Record<string, unknown>]>;
    out[model.collection.collectionName] = indexes.map(([fields, options]) => ({
      key: fields as Record<string, number | string>,
      unique: options.unique === true,
      name: typeof options.name === "string" ? options.name : undefined,
      partial: !!options.partialFilterExpression,
    }));
  }
  return out;
}
