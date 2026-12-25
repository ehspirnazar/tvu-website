import { z } from "zod";
import { isObjectId } from "@/lib/utils/object-id";
import { SITE_PALETTES, isLibraryImageUrl } from "@/lib/content/appearance";

const FORBIDDEN_NAME_CHARS = /[<>{}]/;

const siteNameRule = z
  .string()
  .trim()
  .min(2, "نام سایت باید دست‌کم ۲ کاراکتر باشد.")
  .max(120, "نام سایت نباید بیشتر از ۱۲۰ کاراکتر باشد.")
  .refine((v) => !FORBIDDEN_NAME_CHARS.test(v), {
    message: "نام سایت نباید شامل کاراکترهای <، > یا آکولاد باشد.",
  })
  .refine((v) => !/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/.test(v), {
    message: "نام سایت شامل کاراکتر کنترلی یا جهت‌ی غیرمجاز است.",
  });

const mediaIdRule = z
  .string()
  .trim()
  .refine((v) => v === "" || isObjectId(v), { message: "تصویر انتخاب‌شده نامعتبر است." });

const sectionImageRule = z
  .string()
  .trim()
  .max(500, "نشانی تصویر بیش از حد طولانی است.")
  .refine((v) => v === "" || isLibraryImageUrl(v), {
    message: "تصویر بخش‌ها باید از کتابخانه رسانه انتخاب شود.",
  });

const sectionImagesSchema = z.object({
  hero: sectionImageRule,
  news: sectionImageRule,
  fields: sectionImageRule,
  services: sectionImageRule,
});

export const appearanceSchema = z.object({
  siteName: siteNameRule,
  primaryPalette: z.enum(SITE_PALETTES, { error: "پالت انتخاب‌شده نامعتبر است." }),
  logoMediaId: mediaIdRule,
  heroImageMediaId: mediaIdRule,
  defaultNewsImageMediaId: mediaIdRule,
  sectionImages: sectionImagesSchema,
});

export type AppearanceInput = z.infer<typeof appearanceSchema>;
