import { z } from "zod";
import { CONTENT_FORMATS } from "@/models/enums";
import { contentTextLength } from "@/lib/content/rich-text";

export { contentTextLength };

/** قالب متن محتوا؛ برای سازگاری با داده‌های قبلی اختیاری است و پیش‌فرض «plain» در نظر گرفته می‌شود. */
export const contentFormatRule = z.enum(CONTENT_FORMATS, { error: "قالب متن نامعتبر است." }).optional();
