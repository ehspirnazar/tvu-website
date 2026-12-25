import { z } from "zod";
import { SLUG_REGEX } from "@/lib/utils/slug";
import { EDUCATION_ICONS, QUICK_LINK_ICONS } from "@/models/enums";
import { imageRule } from "./content";

const titleRule = z
  .string()
  .trim()
  .min(3, "عنوان باید دست‌کم ۳ کاراکتر باشد.")
  .max(120, "عنوان نباید بیشتر از ۱۲۰ کاراکتر باشد.");

const slugRule = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "شناسه (Slug) باید دست‌کم ۳ کاراکتر باشد.")
  .max(80, "شناسه (Slug) نباید بیشتر از ۸۰ کاراکتر باشد.")
  .regex(SLUG_REGEX, "شناسه فقط می‌تواند شامل حروف، عدد و خط تیره باشد (بدون فاصله).");

const orderRule = z
  .number({ error: "ترتیب نمایش را به‌صورت عدد وارد کنید." })
  .int("ترتیب نمایش باید عدد صحیح باشد.")
  .min(0, "ترتیب نمایش نمی‌تواند منفی باشد.")
  .max(9999, "ترتیب نمایش نباید بیشتر از ۹۹۹۹ باشد.");

/** متن چندخطی مهارت‌ها (هر خط یا جداشده با ویرگول) را به آرایه‌ای یکتا و تمیز تبدیل می‌کند. */
export function parseSkills(value: string): string[] {
  const parts = value
    .split(/\r?\n|[,،]/)
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set(parts));
}

const skillsRule = z
  .string()
  .trim()
  .max(4000, "فهرست مهارت‌ها بیش از حد طولانی است.")
  .superRefine((value, ctx) => {
    const skills = parseSkills(value);
    if (skills.length > 30) {
      ctx.addIssue({ code: "custom", message: "حداکثر ۳۰ مهارت را وارد کنید." });
    }
    if (skills.some((s) => s.length > 80)) {
      ctx.addIssue({ code: "custom", message: "هر مهارت نباید بیشتر از ۸۰ کاراکتر باشد." });
    }
  });

export const educationCategorySchema = z.object({
  title: titleRule,
  slug: slugRule,
  summary: z
    .string()
    .trim()
    .min(10, "خلاصه باید دست‌کم ۱۰ کاراکتر باشد.")
    .max(320, "خلاصه نباید بیشتر از ۳۲۰ کاراکتر باشد."),
  description: z
    .string()
    .trim()
    .min(20, "توضیحات باید دست‌کم ۲۰ کاراکتر باشد.")
    .max(5000, "توضیحات نباید بیشتر از ۵۰۰۰ کاراکتر باشد."),
  skills: skillsRule,
  icon: z.enum(EDUCATION_ICONS, { error: "آیکون انتخاب‌شده نامعتبر است." }),
  image: imageRule,
  order: orderRule,
  isActive: z.boolean(),
});

export type EducationCategoryInput = z.infer<typeof educationCategorySchema>;

const hrefRule = z
  .string()
  .trim()
  .min(1, "نشانی لینک را وارد کنید.")
  .max(1000, "نشانی لینک بیش از حد طولانی است.")
  .refine((value) => {
    if (!/^https?:\/\/[^\s]+$/i.test(value)) return false;
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "نشانی لینک باید با http:// یا https:// شروع شود و معتبر باشد.");

export const quickLinkSchema = z.object({
  title: titleRule,
  description: z.string().trim().max(500, "توضیح لینک نباید بیشتر از ۵۰۰ کاراکتر باشد."),
  href: hrefRule,
  icon: z.enum(QUICK_LINK_ICONS, { error: "آیکون انتخاب‌شده نامعتبر است." }),
  order: orderRule,
  isActive: z.boolean(),
  openInNewTab: z.boolean(),
});

export type QuickLinkInput = z.infer<typeof quickLinkSchema>;

/** دامنه (host) را از نشانی معتبر لینک استخراج می‌کند. */
export function hostFromHref(href: string): string {
  return new URL(href).host;
}
