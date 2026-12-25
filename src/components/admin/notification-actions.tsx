"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/lib/actions/notification.actions";
import { NOTIFICATIONS_CHANGED_EVENT } from "./notification-bell";

export function MarkAllNotificationsReadButton({ unreadCount }: { unreadCount: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      const res = await markAllNotificationsReadAction();
      if (res.ok) {
        toast.success(res.message ?? "اعلان‌ها خوانده شدند.");
        window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
        router.refresh();
      } else {
        toast.error(res.message ?? "عملیات انجام نشد.");
      }
    });
  return (
    <Button type="button" variant="secondary" onClick={run} disabled={pending || unreadCount === 0}>
      <CheckCheck className="size-4" aria-hidden="true" />
      {pending ? "در حال ثبت…" : "خواندن همه"}
    </Button>
  );
}

export function MarkNotificationReadButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      const res = await markNotificationReadAction(id);
      if (res.ok) {
        toast.success(res.message ?? "اعلان خوانده شد.");
        window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
        router.refresh();
      } else {
        toast.error(res.message ?? "عملیات انجام نشد.");
      }
    });
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={run}
      disabled={pending}
      aria-label={`علامت‌گذاری اعلان «${title}» به‌عنوان خوانده‌شده`}
    >
      <Check className="size-4" aria-hidden="true" />
      {pending ? "در حال ثبت…" : "خوانده شد"}
    </Button>
  );
}
