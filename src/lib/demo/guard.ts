import { isDemoMode } from "@/lib/env";

/** کد و پیام یکنواخت رد درخواست‌های نوشتنی در حالت نمایشی. */
export const DEMO_READ_ONLY_CODE = "DEMO_READ_ONLY" as const;
export const DEMO_READ_ONLY_MESSAGE =
  "حالت نمایشی فقط‌خواندنی است؛ امکان ایجاد، ویرایش یا حذف داده وجود ندارد.";

export class DemoReadOnlyError extends Error {
  readonly code = DEMO_READ_ONLY_CODE;
  constructor(message = DEMO_READ_ONLY_MESSAGE) {
    super(message);
    this.name = "DemoReadOnlyError";
  }
}

/** محافظ سمت سرور: در حالت demo هر عملیات نوشتنی/اتصال به پایگاه داده را رد می‌کند. */
export function assertNotDemoMode(): void {
  if (isDemoMode()) throw new DemoReadOnlyError();
}

/** پاسخ یکنواخت ActionResult برای اکشن‌های مسدودشده در حالت demo. */
export function demoReadOnlyResult(): {
  ok: false;
  code: typeof DEMO_READ_ONLY_CODE;
  message: string;
} {
  return { ok: false, code: DEMO_READ_ONLY_CODE, message: DEMO_READ_ONLY_MESSAGE };
}
