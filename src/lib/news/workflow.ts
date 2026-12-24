import type { NewsStatus } from "@/models/enums";

export const NEWS_STATUS_LABELS: Record<NewsStatus, string> = {
  DRAFT: "پیش‌نویس",
  PENDING_REVIEW: "در انتظار بررسی",
  PUBLISHED: "منتشرشده",
  REJECTED: "ردشده",
};

export type ReviewDecision = "APPROVE" | "REJECT" | "REQUEST_CHANGES";
export const REVIEW_DECISIONS: readonly ReviewDecision[] = ["APPROVE", "REJECT", "REQUEST_CHANGES"];

export function isReviewDecision(value: unknown): value is ReviewDecision {
  return typeof value === "string" && (REVIEW_DECISIONS as readonly string[]).includes(value);
}

/** جریان کاری خبر: DRAFT → PENDING_REVIEW → PUBLISHED | REJECTED (و بازگشت به DRAFT برای اصلاح). */
export const NEWS_TRANSITIONS: Record<NewsStatus, readonly NewsStatus[]> = {
  DRAFT: ["PENDING_REVIEW", "PUBLISHED"],
  PENDING_REVIEW: ["PUBLISHED", "REJECTED", "DRAFT"],
  REJECTED: ["DRAFT", "PENDING_REVIEW"],
  PUBLISHED: ["DRAFT", "PUBLISHED"],
};

export function canTransitionNewsStatus(from: NewsStatus, to: NewsStatus): boolean {
  return from === to || NEWS_TRANSITIONS[from].includes(to);
}

export function nextStatusForReview(decision: ReviewDecision): NewsStatus {
  if (decision === "APPROVE") return "PUBLISHED";
  if (decision === "REJECT") return "REJECTED";
  return "DRAFT";
}
