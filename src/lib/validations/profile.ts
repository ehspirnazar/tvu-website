import { z } from "zod";
import { passwordRule } from "./common";

export const usernameRule = z
  .string()
  .trim()
  .min(3, "نام کاربری باید دست‌کم ۳ کاراکتر باشد.")
  .max(32, "نام کاربری نباید بیشتر از ۳۲ کاراکتر باشد.")
  .regex(/^[A-Za-z0-9_.-]+$/, "فقط حروف انگلیسی، عدد و علامت‌های «_ . -» مجاز است.");

export const emailRule = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "ایمیل را وارد کنید.")
  .pipe(z.email("قالب ایمیل معتبر نیست.").max(254, "ایمیل بیش از حد طولانی است."));

export const profileSchema = z
  .object({
    username: usernameRule,
    email: emailRule,
    currentPassword: z.string().min(1, "برای تأیید تغییرات، رمز عبور فعلی را وارد کنید.").max(128),
    newPassword: z.string().max(128, "رمز عبور نباید بیشتر از ۱۲۸ کاراکتر باشد."),
    confirmPassword: z.string().max(128),
  })
  .superRefine((val, ctx) => {
    if (val.newPassword) {
      const res = passwordRule.safeParse(val.newPassword);
      if (!res.success) {
        ctx.addIssue({ code: "custom", path: ["newPassword"], message: res.error.issues[0].message });
      }
      if (val.newPassword === val.currentPassword) {
        ctx.addIssue({ code: "custom", path: ["newPassword"], message: "رمز جدید باید با رمز فعلی متفاوت باشد." });
      }
    }
    if (val.newPassword !== val.confirmPassword) {
      ctx.addIssue({ code: "custom", path: ["confirmPassword"], message: "تکرار رمز عبور با رمز جدید یکسان نیست." });
    }
  });

export type ProfileInput = z.infer<typeof profileSchema>;
