import { z } from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "نام کاربری یا ایمیل را وارد کنید.")
    .max(254, "مقدار واردشده بیش از حد طولانی است."),
  password: z.string().min(1, "رمز عبور را وارد کنید.").max(128, "رمز عبور نامعتبر است."),
});

export type LoginInput = z.infer<typeof loginSchema>;
