"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { signOut } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { assertAdmin, UnauthorizedError } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { clearAttempts, isLocked, recordFailure } from "@/lib/auth/rate-limit";
import { LOGIN_LIMITS } from "@/lib/auth/rate-limit-core";
import { writeAudit } from "@/lib/audit";
import { profileSchema } from "@/lib/validations/profile";
import { type ActionResult, zodFieldErrors } from "@/lib/validations/common";
import { getClientIp } from "@/lib/utils/ip";

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  let passwordChanged = false;
  try {
    const admin = await assertAdmin();
    const parsed = profileSchema.safeParse(input);
    if (!parsed.success) return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    const data = parsed.data;
    const ip = getClientIp(await headers());

    const attemptKey = `pwcheck:${admin.id}`;
    if (await isLocked(attemptKey)) {
      return { ok: false, message: "تلاش‌های ناموفق زیاد بود. حدود ۱۵ دقیقه بعد دوباره تلاش کنید." };
    }

    const user = await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } });
    if (!(await verifyPassword(user.passwordHash, data.currentPassword))) {
      await recordFailure(attemptKey, LOGIN_LIMITS.passwordChange);
      return { ok: false, fieldErrors: { currentPassword: "رمز عبور فعلی درست نیست." } };
    }
    await clearAttempts(attemptKey);

    const [usernameOwner, emailOwner] = await Promise.all([
      prisma.adminUser.findUnique({ where: { username: data.username.toLowerCase() } }),
      prisma.adminUser.findUnique({ where: { email: data.email } }),
    ]);
    const fieldErrors: Record<string, string> = {};
    if (usernameOwner && usernameOwner.id !== admin.id) fieldErrors.username = "این نام کاربری قبلاً استفاده شده است.";
    if (emailOwner && emailOwner.id !== admin.id) fieldErrors.email = "این ایمیل برای حساب دیگری ثبت شده است.";
    if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };

    const newUsername = data.username.toLowerCase();
    passwordChanged = data.newPassword.length > 0;
    const newHash = passwordChanged ? await hashPassword(data.newPassword) : null;

    const before = { username: user.username, email: user.email };
    const after = { username: newUsername, email: data.email };
    const nothingChanged = !passwordChanged && before.username === after.username && before.email === after.email;
    if (nothingChanged) return { ok: true, message: "تغییری برای ذخیره وجود نداشت." };

    await prisma.$transaction(async (tx) => {
      await tx.adminUser.update({
        where: { id: admin.id },
        data: {
          username: newUsername,
          email: data.email,
          ...(newHash ? { passwordHash: newHash, tokenVersion: { increment: 1 } } : {}),
        },
      });
      await writeAudit(tx, {
        actorId: admin.id,
        action: "UPDATE",
        entityType: "AdminUser",
        entityId: admin.id,
        description: passwordChanged ? "ویرایش اطلاعات حساب و تغییر رمز عبور" : "ویرایش اطلاعات حساب",
        before: { ...before, passwordChanged: false },
        after: { ...after, passwordChanged },
        ipAddress: ip,
      });
    });
    revalidatePath("/admin", "layout");
  } catch (e) {
    if (e instanceof UnauthorizedError) return { ok: false, message: "نشست شما منقضی شده است. دوباره وارد شوید." };
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, message: "نام کاربری یا ایمیل تکراری است." };
    }
    console.error("[updateProfileAction]", e);
    return { ok: false, message: "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کنید." };
  }

  if (passwordChanged) {
    // همه نشست‌های قبلی با افزایش tokenVersion باطل شده‌اند؛ نشست فعلی را هم می‌بندیم.
    await signOut({ redirectTo: "/admin/login?changed=1" });
  }
  return { ok: true, message: "اطلاعات حساب ذخیره شد." };
}
