import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { AdminUser } from "@/models";
import { isDemoMode } from "@/lib/env";
import { DEMO_ADMIN } from "@/lib/demo/fixtures";
import type { Permission, Role } from "./permissions";
import { auth } from "./index";

export type CurrentAdmin = {
  id: string;
  username: string;
  email: string;
  role: Role;
  permissions: Permission[];
  mustChangePassword: boolean;
  createdAt: Date;
  lastLoginAt: Date | null;
  previousLoginAt: Date | null;
};

/**
 * مدیر فعلی را از روی نشست معتبر برمی‌گرداند. نشست فقط وقتی معتبر است که
 * کاربر هنوز در دیتابیس وجود داشته باشد، فعال باشد و tokenVersion آن تغییر نکرده باشد
 * (با تغییر رمز عبور، همه نشست‌های قبلی باطل می‌شوند).
 */
export const getAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  // در حالت نمایشی پنل فقط‌خواندنی است و هویت ثابت نمایشی بدون اتصال به پایگاه داده برگردانده می‌شود.
  if (isDemoMode()) return { ...DEMO_ADMIN, permissions: [] };
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  await connectDB();
  const user = await AdminUser.findById(id).lean<{
    _id: Types.ObjectId;
    username: string;
    email: string;
    role: Role;
    permissions?: Permission[];
    isActive: boolean;
    mustChangePassword?: boolean;
    tokenVersion: number;
    createdAt: Date;
    lastLoginAt: Date | null;
    previousLoginAt: Date | null;
  } | null>();
  if (!user || !user.isActive || user.tokenVersion !== session.user.tokenVersion) return null;
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    role: user.role,
    permissions: user.permissions ?? [],
    mustChangePassword: !!user.mustChangePassword,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt ?? null,
    previousLoginAt: user.previousLoginAt ?? null,
  };
});

/** برای Server Componentها و صفحات: در نبود نشست به صفحه ورود هدایت می‌کند.
 *  اگر تغییر رمز الزامی باشد (اولین ورود یا ریست توسط مدیر)، کاربر فقط به صفحه پروفایل هدایت می‌شود. */
export async function requireAdmin(opts?: AdminAccessOptions): Promise<CurrentAdmin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (admin.mustChangePassword && !opts?.duringPasswordChange) redirect("/admin/profile");
  return admin;
}

export class UnauthorizedError extends Error {
  constructor() {
    super("UNAUTHORIZED");
  }
}

export class PasswordChangeRequiredError extends Error {
  constructor() {
    super("PASSWORD_CHANGE_REQUIRED");
  }
}

type AdminAccessOptions = {
  /** وقتی تغییر رمز الزامی است، فقط صفحه پروفایل برای کاربر باز می‌ماند. */
  duringPasswordChange?: boolean;
};

/** برای Server Actionها و Route Handlerها: بدون نشست معتبر خطا پرتاب می‌کند. */
export async function assertAdmin(opts?: AdminAccessOptions): Promise<CurrentAdmin> {
  const admin = await getAdmin();
  if (!admin) throw new UnauthorizedError();
  if (admin.mustChangePassword && !opts?.duringPasswordChange) throw new PasswordChangeRequiredError();
  return admin;
}
