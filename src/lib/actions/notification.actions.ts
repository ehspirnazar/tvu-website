"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin, PasswordChangeRequiredError, UnauthorizedError } from "@/lib/auth/session";
import {
  countUnreadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notifications.service";
import type { ActionResult } from "@/lib/validations/common";
import { isObjectId } from "@/lib/utils/object-id";
import { isDemoMode } from "@/lib/env";
import { DemoReadOnlyError, demoReadOnlyResult } from "@/lib/demo/guard";

/**
 * شمارش اعلان‌های خوانده‌نشده مدیر فعلی (برای polling سبک نوار بالا).
 * در نبود نشست معتبر خطای عمومی برمی‌گرداند تا زنگ اعلان بی‌صدا خالی بماند.
 */
export async function getUnreadNotificationCountAction(): Promise<ActionResult<{ count: number }>> {
  if (isDemoMode()) return { ok: true, data: { count: 0 } };
  try {
    const admin = await assertAdmin();
    const count = await countUnreadNotifications(admin.id);
    return { ok: true, data: { count } };
  } catch (e) {
    if (e instanceof UnauthorizedError || e instanceof PasswordChangeRequiredError) {
      return { ok: false, message: "نشست معتبر نیست." };
    }
    console.error("[notification.action]", e);
    return { ok: false, message: "دریافت اعلان‌ها ناموفق بود." };
  }
}

async function guard<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  if (isDemoMode()) return demoReadOnlyResult();
  try {
    return await fn();
  } catch (e) {
    if (e instanceof DemoReadOnlyError) return demoReadOnlyResult();
    if (e instanceof UnauthorizedError) return { ok: false, message: "نشست شما منقضی شده است. دوباره وارد شوید." };
    if (e instanceof PasswordChangeRequiredError) return { ok: false, message: "ابتدا باید رمز عبور را تغییر دهید؛ به صفحه «پروفایل من» بروید." };
    console.error("[notification.action]", e);
    return { ok: false, message: "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کنید." };
  }
}

export async function markNotificationReadAction(id: string): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!isObjectId(id)) return { ok: false, message: "شناسه اعلان نامعتبر است." };
    const updated = await markNotificationRead(admin.id, id);
    if (!updated) return { ok: false, message: "این اعلان پیدا نشد یا قبلاً خوانده شده است." };
    revalidatePath("/admin/notifications");
    return { ok: true, data: { id }, message: "اعلان خوانده شد." };
  });
}

export async function markAllNotificationsReadAction(): Promise<ActionResult<{ count: number }>> {
  return guard<{ count: number }>(async () => {
    const admin = await assertAdmin();
    const count = await markAllNotificationsRead(admin.id);
    revalidatePath("/admin/notifications");
    return { ok: true, data: { count }, message: count > 0 ? "همه اعلان‌ها خوانده شدند." : "اعلان خوانده‌نشده‌ای وجود ندارد." };
  });
}
