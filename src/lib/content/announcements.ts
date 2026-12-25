import type { AnnouncementPriority } from "@/models/enums";

export const ANNOUNCEMENT_PRIORITY_META: Record<
  AnnouncementPriority,
  { label: string; tone: "neutral" | "amber" | "danger" }
> = {
  normal: { label: "عادی", tone: "neutral" },
  important: { label: "مهم", tone: "amber" },
  urgent: { label: "فوری", tone: "danger" },
};
