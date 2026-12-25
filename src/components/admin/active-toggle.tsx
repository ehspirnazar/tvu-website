"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { setCategoryActiveAction, setQuickLinkActiveAction } from "@/lib/actions/taxonomy.actions";
import { cn } from "@/lib/utils/cn";

/** کلید تغییر وضعیت فعال/غیرفعال برای حوزه‌های آموزشی و لینک‌های سریع. */
export function ActiveToggle({
  kind,
  id,
  active,
  title,
  entityLabel,
}: {
  kind: "category" | "quickLink";
  id: string;
  active: boolean;
  title: string;
  entityLabel: string;
}) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const next = !active;
  const label = `${next ? "فعال‌سازی" : "غیرفعال‌سازی"} ${entityLabel} «${title}»`;

  const toggle = () =>
    start(async () => {
      const res =
        kind === "category"
          ? await setCategoryActiveAction(id, next)
          : await setQuickLinkActiveAction(id, next);
      if (res.ok) {
        toast.success(res.message ?? "وضعیت تغییر کرد.");
        router.refresh();
      } else {
        toast.error(res.message ?? "تغییر وضعیت انجام نشد.");
      }
    });

  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={label}
      disabled={pending}
      onClick={toggle}
      className={cn(
        "inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold transition-colors disabled:opacity-60",
        active
          ? "border-success/25 bg-success-soft text-success hover:border-success/50"
          : "border-line bg-sunken text-soft hover:border-line-strong",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors",
          active ? "justify-start bg-success" : "justify-end bg-line-strong",
        )}
      >
        <span className="size-3 rounded-full bg-surface shadow-xs" />
      </span>
      {active ? "فعال" : "غیرفعال"}
    </button>
  );
}
