export const NEWS_STATUSES = ["DRAFT", "PENDING_REVIEW", "PUBLISHED", "REJECTED"] as const;
export type NewsStatus = (typeof NEWS_STATUSES)[number];

export const CONTENT_FORMATS = ["plain", "html"] as const;
export type ContentFormat = (typeof CONTENT_FORMATS)[number];

export const AUDIT_STATUSES = ["PENDING", "COMMITTED", "FAILED"] as const;
export type AuditStatus = (typeof AUDIT_STATUSES)[number];

export const AUDIT_ACTIONS = [
  "CREATE",
  "UPDATE",
  "DELETE",
  "LOGIN",
  "LOGOUT",
  "SUBMIT_REVIEW",
  "APPROVE",
  "REJECT",
  "REQUEST_CHANGES",
  "PUBLISH",
  "UNPUBLISH",
  "USER_CREATE",
  "USER_UPDATE",
  "USER_DISABLE",
  "USER_ENABLE",
  "USER_DELETE",
  "ROLE_CHANGE",
  "PASSWORD_RESET",
  "MEDIA_UPLOAD",
  "MEDIA_DELETE",
  "SETTINGS_UPDATE",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const ANNOUNCEMENT_PRIORITIES = ["normal", "important", "urgent"] as const;
export type AnnouncementPriority = (typeof ANNOUNCEMENT_PRIORITIES)[number];

export const NOTIFICATION_TYPES = [
  "NEWS_SUBMITTED",
  "NEWS_APPROVED",
  "NEWS_REJECTED",
  "CHANGES_REQUESTED",
  "NEWS_PUBLISHED",
  "ANNOUNCEMENT_SUBMITTED",
  "ANNOUNCEMENT_PUBLISHED",
  "ANNOUNCEMENT_REJECTED",
  "EVENT_SUBMITTED",
  "EVENT_PUBLISHED",
  "EVENT_REJECTED",
  "ACCOUNT_CREATED",
  "PERMISSIONS_CHANGED",
  "ACCOUNT_DISABLED",
  "ADMIN_EVENT",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const MEDIA_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type MediaMimeType = (typeof MEDIA_MIME_TYPES)[number];

export const EDUCATION_ICONS = ["cpu", "zap", "cog", "hardhat", "sprout", "briefcase", "palette", "flask"] as const;
export type EducationIcon = (typeof EDUCATION_ICONS)[number];

export const QUICK_LINK_ICONS = ["video", "graduation", "layout", "users", "clipboard", "building"] as const;
export type QuickLinkIcon = (typeof QUICK_LINK_ICONS)[number];
