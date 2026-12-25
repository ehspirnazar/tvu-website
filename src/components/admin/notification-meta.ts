import type { NotificationType } from "@/models/enums";

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  NEWS_SUBMITTED: "ارسال برای بررسی",
  NEWS_APPROVED: "تأیید خبر",
  NEWS_REJECTED: "رد خبر",
  CHANGES_REQUESTED: "درخواست اصلاح",
  NEWS_PUBLISHED: "انتشار خبر",
  ANNOUNCEMENT_SUBMITTED: "ارسال اطلاعیه برای بررسی",
  ANNOUNCEMENT_PUBLISHED: "انتشار اطلاعیه",
  ANNOUNCEMENT_REJECTED: "رد اطلاعیه",
  EVENT_SUBMITTED: "ارسال رویداد برای بررسی",
  EVENT_PUBLISHED: "انتشار رویداد",
  EVENT_REJECTED: "رد رویداد",
  ACCOUNT_CREATED: "ایجاد حساب",
  PERMISSIONS_CHANGED: "تغییر مجوزها",
  ACCOUNT_DISABLED: "غیرفعال‌سازی حساب",
  ADMIN_EVENT: "رویداد مدیریتی",
};

export const NOTIFICATION_TYPE_TONE: Record<NotificationType, "neutral" | "teal" | "amber" | "success" | "danger"> = {
  NEWS_SUBMITTED: "teal",
  NEWS_APPROVED: "success",
  NEWS_REJECTED: "danger",
  CHANGES_REQUESTED: "amber",
  NEWS_PUBLISHED: "success",
  ANNOUNCEMENT_SUBMITTED: "teal",
  ANNOUNCEMENT_PUBLISHED: "success",
  ANNOUNCEMENT_REJECTED: "danger",
  EVENT_SUBMITTED: "teal",
  EVENT_PUBLISHED: "success",
  EVENT_REJECTED: "danger",
  ACCOUNT_CREATED: "teal",
  PERMISSIONS_CHANGED: "amber",
  ACCOUNT_DISABLED: "danger",
  ADMIN_EVENT: "neutral",
};
