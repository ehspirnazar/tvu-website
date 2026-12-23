import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { auth } from "./index";

export type CurrentAdmin = {
  id: string;
  username: string;
  email: string;
  role: "ADMIN";
  createdAt: Date;
  lastLoginAt: Date | null;
  previousLoginAt: Date | null;
};

/**
 * مدیر فعلی را از روی نشست معتبر برمی‌گرداند. نشست فقط وقتی معتبر است که
 * کاربر هنوز در دیتابیس وجود داشته باشد و tokenVersion آن تغییر نکرده باشد
 * (با تغییر رمز عبور، همه نشست‌های قبلی باطل می‌شوند).
 */
export const getAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await prisma.adminUser.findUnique({ where: { id } });
  if (!user || user.role !== "ADMIN" || user.tokenVersion !== session.user.tokenVersion) return null;
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: "ADMIN",
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    previousLoginAt: user.previousLoginAt,
  };
});

/** برای Server Componentها و صفحات: در نبود نشست به صفحه ورود هدایت می‌کند. */
export async function requireAdmin(): Promise<CurrentAdmin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export class UnauthorizedError extends Error {
  constructor() {
    super("UNAUTHORIZED");
  }
}

/** برای Server Actionها و Route Handlerها: بدون نشست معتبر خطا پرتاب می‌کند. */
export async function assertAdmin(): Promise<CurrentAdmin> {
  const admin = await getAdmin();
  if (!admin) throw new UnauthorizedError();
  return admin;
}
