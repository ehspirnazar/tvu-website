"use server";

import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { auth, signIn, signOut, identifierKey, ipKey } from "@/lib/auth";
import { isLocked } from "@/lib/auth/rate-limit";
import { prisma } from "@/lib/db/prisma";
import { writeAudit } from "@/lib/audit";
import { loginSchema } from "@/lib/validations/auth";
import { type ActionResult, zodFieldErrors } from "@/lib/validations/common";
import { getClientIp } from "@/lib/utils/ip";

const LOCKED_MESSAGE = "تعداد تلاش‌های ناموفق بیش از حد مجاز بود. حدود ۱۵ دقیقه بعد دوباره تلاش کنید.";

export async function loginAction(input: unknown): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: zodFieldErrors(parsed.error) };
  const { identifier, password } = parsed.data;

  const ip = getClientIp(await headers());
  if ((await isLocked(identifierKey(identifier))) || (await isLocked(ipKey(ip)))) {
    return { ok: false, message: LOCKED_MESSAGE };
  }

  try {
    await signIn("credentials", { identifier, password, redirect: false });
    return { ok: true };
  } catch (e) {
    if (e instanceof AuthError) {
      if ((await isLocked(identifierKey(identifier))) || (await isLocked(ipKey(ip)))) {
        return { ok: false, message: LOCKED_MESSAGE };
      }
      return { ok: false, message: "نام کاربری/ایمیل یا رمز عبور درست نیست." };
    }
    console.error("[loginAction]", e);
    return { ok: false, message: "ورود با خطا مواجه شد. دوباره تلاش کنید." };
  }
}

export async function logoutAction(): Promise<void> {
  const session = await auth();
  if (session?.user?.id) {
    const ip = getClientIp(await headers());
    const actor = await prisma.adminUser.findUnique({ where: { id: session.user.id }, select: { id: true, username: true } });
    if (actor) {
      await prisma.$transaction((tx) =>
        writeAudit(tx, {
          actorId: actor.id,
          action: "LOGOUT",
          entityType: "AdminUser",
          entityId: actor.id,
          description: `خروج مدیر «${actor.username}»`,
          ipAddress: ip,
        }),
      );
    }
  }
  await signOut({ redirectTo: "/admin/login" });
}
