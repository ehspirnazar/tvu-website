import type { NewsStatus } from "@/models/enums";
import { ANNOUNCEMENT_PRIORITY_META } from "@/lib/content/announcements";

export { ANNOUNCEMENT_PRIORITY_META };

export const CONTENT_STATUS_META: Record<NewsStatus, { label: string; tone: "success" | "amber" | "teal" | "danger" }> = {
  DRAFT: { label: "پیش‌نویس", tone: "amber" },
  PENDING_REVIEW: { label: "در انتظار بررسی", tone: "teal" },
  PUBLISHED: { label: "منتشرشده", tone: "success" },
  REJECTED: { label: "رد شده", tone: "danger" },
};
