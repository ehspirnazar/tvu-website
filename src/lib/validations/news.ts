import { z } from "zod";
import { isObjectId } from "@/lib/utils/object-id";
import { SLUG_REGEX } from "@/lib/utils/slug";
import { contentFormatRule, contentTextLength } from "@/lib/validations/content-format";

const imageRule = z
  .string()
  .trim()
  .max(500, "نشانی تصویر بیش از حد طولانی است.")
  .refine((v) => v === "" || /^\/(images|uploads)\/[\w./-]+$/.test(v) || /^https:\/\/[^\s]+$/.test(v), {
    message: "نشانی تصویر باید با /images/ یا https:// شروع شود.",
  });

export const newsSchema = z
  .object({
    title: z.string().trim().min(5, "عنوان باید دست‌کم ۵ کاراکتر باشد.").max(160, "عنوان نباید بیشتر از ۱۶۰ کاراکتر باشد."),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, "شناسه (Slug) باید دست‌کم ۳ کاراکتر باشد.")
      .max(80, "شناسه (Slug) نباید بیشتر از ۸۰ کاراکتر باشد.")
      .regex(SLUG_REGEX, "شناسه فقط می‌تواند شامل حروف، عدد و خط تیره باشد (بدون فاصله)."),
    excerpt: z.string().trim().min(20, "خلاصه خبر باید دست‌کم ۲۰ کاراکتر باشد.").max(320, "خلاصه خبر نباید بیشتر از ۳۲۰ کاراکتر باشد."),
    content: z.string().trim().max(20000, "متن خبر بیش از حد طولانی است."),
    contentFormat: contentFormatRule,
    image: imageRule,
    publisher: z.string().trim().min(2, "نام منتشرکننده را وارد کنید.").max(80, "نام منتشرکننده بیش از حد طولانی است."),
    categoryId: z.string().min(1, "دسته‌بندی را انتخاب کنید.").refine(isObjectId, "دسته‌بندی انتخاب‌شده معتبر نیست."),
    status: z.enum(["DRAFT", "PUBLISHED"], { error: "وضعیت انتشار نامعتبر است." }),
    isFeatured: z.boolean(),
  })
  .superRefine((val, ctx) => {
    if (contentTextLength(val.content, val.contentFormat) < 50) {
      ctx.addIssue({ code: "custom", path: ["content"], message: "متن کامل خبر باید دست‌کم ۵۰ کاراکتر باشد." });
    }
  });

export type NewsInput = z.infer<typeof newsSchema>;
