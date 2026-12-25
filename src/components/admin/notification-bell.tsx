"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { getUnreadNotificationCountAction } from "@/lib/actions/notification.actions";
import { toFa } from "@/lib/utils/persian";

/** رویداد پنجره‌ای برای همگام‌سازی فوری نشانگر زنگ پس از خواندن اعلان‌ها. */
export const NOTIFICATIONS_CHANGED_EVENT = "notifications:changed";

const POLL_INTERVAL_MS = 30_000;

/**
 * زنگ اعلان‌ها با polling سبک (هر ۳۰ ثانیه، فقط وقتی تب نمایان است) و
 * به‌روزرسانی فوری هنگام بازگشت فوکوس یا رویداد خوانده‌شدن اعلان.
 */
export function NotificationBell() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const res = await getUnreadNotificationCountAction();
        if (active && res.ok && res.data) setCount(res.data.count);
      } catch {
        // خطای شبکه/نشست: نشانگر دست‌نخورده می‌ماند و در نوبت بعدی تلاش می‌شود.
      }
    };
    void load();
    const timer = window.setInterval(load, POLL_INTERVAL_MS);
    const onFocus = () => void load();
    const onChange = () => void load();
    document.addEventListener("visibilitychange", onFocus);
    window.addEventListener("focus", onFocus);
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onFocus);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange);
    };
  }, []);

  return (
    <Link
      href="/admin/notifications"
      data-testid="notification-bell"
      aria-label={count > 0 ? `اعلان‌ها — ${toFa(count)} خوانده‌نشده` : "اعلان‌ها"}
      title={count > 0 ? `${toFa(count)} اعلان خوانده‌نشده` : "اعلان‌ها"}
      className="relative inline-flex size-10 items-center justify-center rounded-lg border border-line text-soft transition-colors hover:border-line-strong hover:bg-sunken"
    >
      <Bell className="size-5" aria-hidden="true" />
      {count > 0 && (
        <span
          data-testid="notification-badge"
          className="absolute -end-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[0.65rem] font-bold leading-none text-paper"
        >
          {count > 99 ? "۹۹+" : toFa(count)}
        </span>
      )}
    </Link>
  );
}
