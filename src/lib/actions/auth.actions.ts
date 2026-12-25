"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { auth, signIn, signOut, identifierKey, ipKey } from "@/lib/auth";
import { isLocked } from "@/lib/auth/rate-limit";
import { connectDB } from "@/lib/db/mongoose";
import { AdminUser } from "@/models";
import { writeStandaloneAudit } from "@/lib/audit";
import { loginSchema } from "@/lib/validations/auth";
import { type ActionResult, zodFieldErrors } from "@/lib/validations/common";
import { getClientIp } from "@/lib/utils/ip";
import { isDemoMode } from "@/lib/env";
import { demoReadOnlyResult } from "@/lib/demo/guard";

const LOCKED_MESSAGE = "تعداد تلاش‌های ناموفق بیش از حد مجاز بود. حدود ۱۵ دقیقه بعد دوباره تلاش کنید.";

export async function loginAction(input: unknown): Promise<ActionResult<{ mustChangePassword: boolean }>> {
  if (isDemoMode()) return demoReadOnlyResult();
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: zodFieldErrors(parsed.error) };
  const { identifier, password } = parsed.data;

  const ip = getClientIp(await headers());
  if ((await isLocked(identifierKey(identifier))) || (await isLocked(ipKey(ip)))) {
    return { ok: false, message: LOCKED_MESSAGE };
  }

  try {
    await signIn("credentials", { identifier, password, redirect: false });
    await connectDB();
    const normalized = identifier.trim().toLowerCase();
    const user = await AdminUser.findOne({ $or: [{ username: normalized }, { email: normalized }] })
      .select("mustChangePassword")
      .lean<{ mustChangePassword?: boolean } | null>();
    return { ok: true, data: { mustChangePassword: !!user?.mustChangePassword } };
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
  if (isDemoMode()) redirect("/admin/login");
  const session = await auth();
  if (session?.user?.id) {
    const ip = getClientIp(await headers());
    await connectDB();
    const actor = await AdminUser.findById(session.user.id).select("username").lean<{ _id: unknown; username: string } | null>();
    if (actor) {
      await writeStandaloneAudit({
        actorId: session.user.id,
        action: "LOGOUT",
        entityType: "AdminUser",
        entityId: session.user.id,
        description: `خروج مدیر «${actor.username}»`,
        ipAddress: ip,
      });
    }
  }
  await signOut({ redirectTo: "/admin/login" });
}
