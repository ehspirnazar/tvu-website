export const SITE_PALETTES = ["blueprint", "teal", "amber"] as const;
export type SitePalette = (typeof SITE_PALETTES)[number];

export const DEFAULT_SITE_NAME = "دانشگاه ملی مهارت";

export type PaletteMeta = {
  label: string;
  description: string;
  swatches: [string, string, string];
};

/** برچسب و نمونه رنگ پالت‌ها برای فرم نمای سایت و پیش‌نمایش (فقط نمایشی). */
export const PALETTE_META: Record<SitePalette, PaletteMeta> = {
  blueprint: {
    label: "سرمه‌ای دانشگاهی",
    description: "پالت پیش‌فرض؛ سرمه‌ای رسمی با سبزآبی پیوند و طلایی نشانه‌ها.",
    swatches: ["#123b54", "#0d6b66", "#b08333"],
  },
  teal: {
    label: "سبزآبی مهارت",
    description: "سبزآبی آرام برای پیوندها و نشانه‌ها با کنسول تیره‌ی هم‌خانواده.",
    swatches: ["#0d5e5a", "#0f766e", "#d2a24c"],
  },
  amber: {
    label: "کهربایی کارگاه",
    description: "کهربایی گرم با کنسول قهوه‌ای تیره برای حس کارگاهی و صنعتی.",
    swatches: ["#7a4b12", "#8a5a18", "#e0b768"],
  },
};

export const SECTION_IMAGE_LABELS: Record<"hero" | "news" | "fields" | "services", string> = {
  hero: "پس‌زمینه بخش هیرو",
  news: "تصویر شاخص بخش اخبار",
  fields: "تصویر شاخص بخش حوزه‌ها",
  services: "تصویر شاخص بخش خدمات",
};

/** نشانی تصویر کتابخانه رسانه که با شناسه تصادفی UUID ذخیره شده است. */
export function isLibraryImageUrl(value: string): boolean {
  return /^\/api\/media\/images\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/.test(value);
}

/** نشانی امن برای نمایش تصویر در سایت عمومی (کتابخانه رسانه، تصاویر همراه یا https). */
export function isSafePublicImageUrl(value: string): boolean {
  return (
    isLibraryImageUrl(value) ||
    /^\/(images|uploads)\/[\w./-]+$/.test(value) ||
    /^https:\/\/[^\s]+$/.test(value)
  );
}
