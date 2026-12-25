import type { ContentSection } from "@/lib/auth/permissions";

export const CONTENT_KINDS = ["announcements", "events"] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

export function isContentKind(value: unknown): value is ContentKind {
  return typeof value === "string" && (CONTENT_KINDS as readonly string[]).includes(value);
}

export type ContentKindMeta = {
  section: ContentSection;
  entityType: "Announcement" | "Event";
  /** نام مفرد برای متن‌های فارسی (اطلاعیه / رویداد). */
  label: string;
  basePath: string;
};

export const CONTENT_KIND_META: Record<ContentKind, ContentKindMeta> = {
  announcements: {
    section: "ANNOUNCEMENTS",
    entityType: "Announcement",
    label: "اطلاعیه",
    basePath: "/admin/announcements",
  },
  events: {
    section: "EVENTS",
    entityType: "Event",
    label: "رویداد",
    basePath: "/admin/events",
  },
};
