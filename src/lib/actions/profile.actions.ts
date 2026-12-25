"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { signOut } from "@/lib/auth";
import { connectDB } from "@/lib/db/mongoose";
import { AdminUser } from "@/models";
import { assertAdmin, UnauthorizedError } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { clearAttempts, isLocked, recordFailure } from "@/lib/auth/rate-limit";
import { LOGIN_LIMITS } from "@/lib/auth/rate-limit-core";
import { MutationNotAppliedError, runAuditedWrite } from "@/lib/audit";
import { isDuplicateKeyError } from "@/lib/db/errors";
import { profileSchema } from "@/lib/validations/profile";
import { type ActionResult, zodFieldErrors } from "@/lib/validations/common";
import { getClientIp } from "@/lib/utils/ip";
import { isDemoMode } from "@/lib/env";
import { DemoReadOnlyError, demoReadOnlyResult } from "@/lib/demo/guard";

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  if (isDemoMode()) return demoReadOnlyResult();
  let passwordChanged = false;
  try {
    // تغییر رمز دقیقاً همان کاری است که برای رفع الزام لازم است؛ پس این اکشن مجاز است.
    const admin = await assertAdmin({ duringPasswordChange: true });
    const parsed = profileSchema.safeParse(input);
    if (!parsed.success) return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    const data = parsed.data;
    if (admin.mustChangePassword && !data.newPassword) {
      return { ok: false, fieldErrors: { newPassword: "برای دسترسی به پنل، تعیین رمز عبور جدید الزامی است." } };
    }
    await connectDB();
    const ip = getClientIp(await headers());

    const attemptKey = `pwcheck:${admin.id}`;
    if (await isLocked(attemptKey)) {
      return { ok: false, message: "تلاش‌های ناموفق زیاد بود. حدود ۱۵ دقیقه بعد دوباره تلاش کنید." };
    }

    const user = await AdminUser.findById(admin.id)
      .select("+passwordHash username email tokenVersion")
      .lean<{ _id: unknown; username: string; email: string; passwordHash?: string; tokenVersion: number } | null>();
    if (!user || !user.passwordHash) return { ok: false, message: "نشست شما منقضی شده است. دوباره وارد شوید." };

    if (!(await verifyPassword(user.passwordHash, data.currentPassword))) {
      await recordFailure(attemptKey, LOGIN_LIMITS.passwordChange);
      return { ok: false, fieldErrors: { currentPassword: "رمز عبور فعلی درست نیست." } };
    }
    await clearAttempts(attemptKey);

    const newUsername = data.username.toLowerCase();
    const [usernameOwner, emailOwner] = await Promise.all([
      AdminUser.findOne({ username: newUsername }).select("_id").lean<{ _id: unknown } | null>(),
      AdminUser.findOne({ email: data.email }).select("_id").lean<{ _id: unknown } | null>(),
    ]);
    const fieldErrors: Record<string, string> = {};
    if (usernameOwner && String(usernameOwner._id) !== admin.id) fieldErrors.username = "این نام کاربری قبلاً استفاده شده است.";
    if (emailOwner && String(emailOwner._id) !== admin.id) fieldErrors.email = "این ایمیل برای حساب دیگری ثبت شده است.";
    if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };

    passwordChanged = data.newPassword.length > 0;
    const newHash = passwordChanged ? await hashPassword(data.newPassword) : null;

    const before = { username: user.username, email: user.email, passwordChanged: false };
    const after = { username: newUsername, email: data.email, passwordChanged };
    const nothingChanged = !passwordChanged && before.username === after.username && before.email === after.email;
    if (nothingChanged) return { ok: true, message: "تغییری برای ذخیره وجود نداشت." };

    await runAuditedWrite({
      actorId: admin.id,
      action: "UPDATE",
      entityType: "AdminUser",
      entityId: admin.id,
      description: passwordChanged ? "ویرایش اطلاعات حساب و تغییر رمز عبور" : "ویرایش اطلاعات حساب",
      before,
      after,
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const update: Record<string, unknown> = {
          $set: {
            username: newUsername,
            email: data.email,
            lastAuditId: auditId,
            ...(newHash ? { passwordHash: newHash, mustChangePassword: false } : {}),
          },
          $push: { appliedAuditIds: auditId },
        };
        if (newHash) update.$inc = { tokenVersion: 1 };
        const updated = await AdminUser.findByIdAndUpdate(admin.id, update, { returnDocument: "after", runValidators: true }).lean();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });
    revalidatePath("/admin", "layout");
  } catch (e) {
    if (e instanceof DemoReadOnlyError) return demoReadOnlyResult();
    if (e instanceof UnauthorizedError) return { ok: false, message: "نشست شما منقضی شده است. دوباره وارد شوید." };
    if (isDuplicateKeyError(e)) return { ok: false, message: "نام کاربری یا ایمیل تکراری است." };
    console.error("[updateProfileAction]", e);
    return { ok: false, message: "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کنید." };
  }

  if (passwordChanged) {
    // همه نشست‌های قبلی با افزایش tokenVersion باطل شده‌اند؛ نشست فعلی را هم می‌بندیم.
    await signOut({ redirectTo: "/admin/login?changed=1" });
  }
  return { ok: true, message: "اطلاعات حساب ذخیره شد." };
}
