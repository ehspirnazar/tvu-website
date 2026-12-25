import { z } from "zod";
import { SLUG_REGEX } from "@/lib/utils/slug";
import { ANNOUNCEMENT_PRIORITIES } from "@/models/enums";
import { contentFormatRule, contentTextLength } from "@/lib/validations/content-format";

export const imageRule = z
  .string()
  .trim()
  .max(500, "نشانی تصویر بیش از حد طولانی است.")
  .refine((v) => v === "" || /^\/(images|uploads)\/[\w./-]+$/.test(v) || /^\/api\/media\/[\w./-]+$/.test(v) || /^https:\/\/[^\s]+$/.test(v), {
    message: "نشانی تصویر باید با /images/، /api/media/ یا https:// شروع شود.",
  });

const titleRule = z
  .string()
  .trim()
  .min(5, "عنوان باید دست‌کم ۵ کاراکتر باشد.")
  .max(160, "عنوان نباید بیشتر از ۱۶۰ کاراکتر باشد.");

const slugRule = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "شناسه (Slug) باید دست‌کم ۳ کاراکتر باشد.")
  .max(80, "شناسه (Slug) نباید بیشتر از ۸۰ کاراکتر باشد.")
  .regex(SLUG_REGEX, "شناسه فقط می‌تواند شامل حروف، عدد و خط تیره باشد (بدون فاصله).");

const summaryRule = z
  .string()
  .trim()
  .min(20, "خلاصه باید دست‌کم ۲۰ کاراکتر باشد.")
  .max(320, "خلاصه نباید بیشتر از ۳۲۰ کاراکتر باشد.");

const contentRule = z.string().trim().max(20000, "متن بیش از حد طولانی است.");

const statusRule = z.enum(["DRAFT", "PUBLISHED"], { error: "وضعیت انتشار نامعتبر است." });

const optionalDateRule = (message: string) =>
  z.string().trim().refine((v) => v === "" || !Number.isNaN(Date.parse(v)), message);

function checkMinContent(
  val: { content: string; contentFormat?: "plain" | "html" },
  ctx: z.RefinementCtx,
) {
  if (contentTextLength(val.content, val.contentFormat) < 50) {
    ctx.addIssue({ code: "custom", path: ["content"], message: "متن کامل باید دست‌کم ۵۰ کاراکتر باشد." });
  }
}

export const announcementSchema = z
  .object({
    title: titleRule,
    slug: slugRule,
    summary: summaryRule,
    content: contentRule,
    contentFormat: contentFormatRule,
    image: imageRule,
    priority: z.enum(ANNOUNCEMENT_PRIORITIES, { error: "اولویت اطلاعیه نامعتبر است." }),
    isPinned: z.boolean(),
    expiresAt: optionalDateRule("تاریخ انقضا نامعتبر است."),
    status: statusRule,
  })
  .superRefine(checkMinContent);

export type AnnouncementInput = z.infer<typeof announcementSchema>;

export const eventSchema = z
  .object({
    title: titleRule,
    slug: slugRule,
    summary: summaryRule,
    content: contentRule,
    contentFormat: contentFormatRule,
    image: imageRule,
    startAt: z.string().trim().refine((v) => v !== "" && !Number.isNaN(Date.parse(v)), "تاریخ و ساعت شروع رویداد را وارد کنید."),
    endAt: optionalDateRule("تاریخ پایان نامعتبر است."),
    location: z.string().trim().max(200, "مکان رویداد نباید بیشتر از ۲۰۰ کاراکتر باشد."),
    status: statusRule,
  })
  .superRefine((val, ctx) => {
    if (val.endAt && Date.parse(val.endAt) <= Date.parse(val.startAt)) {
      ctx.addIssue({ code: "custom", path: ["endAt"], message: "تاریخ پایان باید بعد از تاریخ شروع باشد." });
    }
    checkMinContent(val, ctx);
  });

export type EventInput = z.infer<typeof eventSchema>;
