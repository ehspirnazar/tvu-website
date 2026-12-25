import type { EducationIcon, QuickLinkIcon } from "@/models/enums";

export const CATEGORY_ENTITY_LABEL = "حوزه آموزشی";
export const QUICK_LINK_ENTITY_LABEL = "لینک سریع";

export const EDUCATION_ICON_LABELS: Record<EducationIcon, string> = {
  cpu: "رایانه و شبکه",
  zap: "برق و الکترونیک",
  cog: "مکانیک و ساخت",
  hardhat: "عمران و ساختمان",
  sprout: "کشاورزی و محیط‌زیست",
  briefcase: "کسب‌وکار و خدمات",
  palette: "هنر و صنایع دستی",
  flask: "شیمی و آزمایشگاه",
};

export const QUICK_LINK_ICON_LABELS: Record<QuickLinkIcon, string> = {
  video: "ویدئو و کلاس مجازی",
  graduation: "آموزش و فارغ‌التحصیلی",
  layout: "سامانه و داشبورد",
  users: "کاربران و خدمات دانشجویی",
  clipboard: "فرم و پذیرش",
  building: "سازمان و دانشگاه",
};
