import { z } from "zod";
import { ASSIGNABLE_PERMISSIONS } from "@/lib/auth/permissions";
import { passwordRule } from "./common";
import { emailRule, usernameRule } from "./profile";

/**
 * نقش‌هایی که از ماژول مدیریت کاربران قابل انتخاب‌اند.
 * حساب SUPER_ADMIN یگانه و محافظت‌شده است و فقط از صفحه «پروفایل من» مدیریت می‌شود.
 */
export const MANAGEABLE_ROLES = ["ADMIN", "EDITOR", "AUTHOR"] as const;
export type ManageableRole = (typeof MANAGEABLE_ROLES)[number];

const roleSchema = z.enum(MANAGEABLE_ROLES, { error: "نقش کاربر نامعتبر است." });
// منبع یکتا: فقط مجوزهای قابل واگذاری به نقش «مدیر» (بدون MANAGE_APPEARANCE).
const permissionSchema = z.enum(ASSIGNABLE_PERMISSIONS, { error: "مجوز واگذارشده نامعتبر است." });

export const createUserSchema = z.object({
  username: usernameRule,
  email: emailRule,
  password: passwordRule,
  role: roleSchema,
  permissions: z.array(permissionSchema).default([]),
  isActive: z.boolean().default(true),
});

export const updateUserSchema = z
  .object({
    username: usernameRule,
    email: emailRule,
    role: roleSchema,
    permissions: z.array(permissionSchema).default([]),
    isActive: z.boolean(),
    /** خالی = بدون تغییر. با تنظیم آن، رمز کاربر بازنشانی می‌شود (ابطال نشست‌ها + الزام تغییر رمز). */
    newPassword: z.string().max(128, "رمز عبور نباید بیشتر از ۱۲۸ کاراکتر باشد."),
  })
  .superRefine((val, ctx) => {
    if (val.newPassword) {
      const res = passwordRule.safeParse(val.newPassword);
      if (!res.success) {
        ctx.addIssue({ code: "custom", path: ["newPassword"], message: res.error.issues[0].message });
      }
    }
  });

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
