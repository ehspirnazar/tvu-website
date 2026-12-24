"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

/** هر دو آیکون رندر می‌شوند و با کلاس dark نمایش داده می‌شوند؛ بنابراین ناسازگاری Hydration رخ نمی‌دهد. */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className={
        "inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-line-strong hover:bg-sunken " +
        (className ?? "")
      }
      aria-label="تغییر حالت نمایش روشن / تاریک"
      title="تغییر حالت نمایش"
    >
      <Sun className="hidden size-[1.15rem] dark:block" aria-hidden="true" />
      <Moon className="size-[1.15rem] dark:hidden" aria-hidden="true" />
    </button>
  );
}
