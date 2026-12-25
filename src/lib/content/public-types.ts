import type { EducationIcon, QuickLinkIcon } from "@/models/enums";
import { SERVICES } from "@/content/site";

/** انواع مشترک داده‌های عمومی سایت (قابل استفاده در Server و Client Components). */
export type PublicField = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  skills: string[];
  icon: EducationIcon;
  image: string | null;
};

export type PublicServiceLink = {
  id: string;
  title: string;
  description: string;
  href: string;
  host: string;
  icon: QuickLinkIcon;
  openInNewTab: boolean;
};

/** جایگزین ثابت برای صفحاتی که خارج از چیدمان عمومی رندر می‌شوند (مثل not-found). */
export function staticPublicServices(): PublicServiceLink[] {
  return SERVICES.map((s) => ({ ...s, openInNewTab: true }));
}
