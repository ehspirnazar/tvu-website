import type { AnnouncementPriority, NewsStatus } from "@/models/enums";

export const CONTENT_STATUS_META: Record<NewsStatus, { label: string; tone: "success" | "amber" | "teal" | "danger" }> = {
  DRAFT: { label: "پیش‌نویس", tone: "amber" },
  PENDING_REVIEW: { label: "در انتظار بررسی", tone: "teal" },
  PUBLISHED: { label: "منتشرشده", tone: "success" },
  REJECTED: { label: "رد شده", tone: "danger" },
};

export const ANNOUNCEMENT_PRIORITY_META: Record<AnnouncementPriority, { label: string; tone: "neutral" | "amber" | "danger" }> = {
  normal: { label: "عادی", tone: "neutral" },
  important: { label: "مهم", tone: "amber" },
  urgent: { label: "فوری", tone: "danger" },
};
