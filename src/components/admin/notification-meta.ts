import type { NotificationType } from "@/models/enums";

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  NEWS_SUBMITTED: "ارسال برای بررسی",
  NEWS_APPROVED: "تأیید خبر",
  NEWS_REJECTED: "رد خبر",
  CHANGES_REQUESTED: "درخواست اصلاح",
  NEWS_PUBLISHED: "انتشار خبر",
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
  ACCOUNT_CREATED: "teal",
  PERMISSIONS_CHANGED: "amber",
  ACCOUNT_DISABLED: "danger",
  ADMIN_EVENT: "neutral",
};
