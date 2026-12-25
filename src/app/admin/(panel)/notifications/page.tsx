import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { NOTIFICATION_TYPE_LABELS, NOTIFICATION_TYPE_TONE } from "@/components/admin/notification-meta";
import { MarkAllNotificationsReadButton, MarkNotificationReadButton } from "@/components/admin/notification-actions";
import { Badge, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { requireAdmin } from "@/lib/auth/session";
import { NOTIFICATIONS_PAGE_SIZE, listNotifications } from "@/services/notifications.service";
import { first, pageCount, parsePage } from "@/lib/utils/pagination";
import { formatJalaliDate, toFa } from "@/lib/utils/persian";
import { cn } from "@/lib/utils/cn";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "اعلان‌ها" };

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (isDemoMode()) return <DemoUnavailable title="اعلان‌ها" />;
  const admin = await requireAdmin();
  const sp = await searchParams;
  const unreadOnly = first(sp.filter) === "unread";
  const page = parsePage(sp.page);
  const { items, total, unreadCount } = await listNotifications(admin.id, { unreadOnly, page });
  const totalPages = pageCount(total, NOTIFICATIONS_PAGE_SIZE);

  return (
    <>
      <PageTitle
        title="اعلان‌ها"
        description={
          unreadCount > 0
            ? `${toFa(unreadCount)} اعلان خوانده‌نشده از ${toFa(total)} اعلان${unreadOnly ? " (فیلتر خوانده‌نشده)" : ""}`
            : `همه اعلان‌ها خوانده شده‌اند — ${toFa(total)} اعلان${unreadOnly ? " (فیلتر خوانده‌نشده)" : ""}`
        }
        actions={<MarkAllNotificationsReadButton unreadCount={unreadCount} />}
      />

      <nav aria-label="فیلتر اعلان‌ها" className="mb-6 flex flex-wrap gap-2">
        <ButtonLink href="/admin/notifications" variant={unreadOnly ? "ghost" : "secondary"} size="sm">
          همه
        </ButtonLink>
        <ButtonLink href="/admin/notifications?filter=unread" variant={unreadOnly ? "secondary" : "ghost"} size="sm">
          خوانده‌نشده{unreadCount > 0 ? ` (${toFa(unreadCount)})` : ""}
        </ButtonLink>
      </nav>

      {items.length === 0 ? (
        <EmptyState
          title={unreadOnly ? "اعلان خوانده‌نشده‌ای وجود ندارد" : "هنوز اعلانی ندارید"}
          description="اعلان‌های گردش کاری خبر (ارسال برای بررسی، درخواست اصلاح، انتشار یا رد) اینجا نمایش داده می‌شوند."
          action={unreadOnly ? <ButtonLink href="/admin/notifications" variant="secondary">نمایش همه اعلان‌ها</ButtonLink> : undefined}
        />
      ) : (
        <ul className="space-y-3">
          {items.map((n) => {
            const unread = n.readAt === null;
            return (
              <li
                key={n.id}
                data-testid="notification-item"
                data-unread={unread ? "true" : "false"}
                className={cn(
                  "rounded-[var(--radius-card)] border p-4 sm:p-5",
                  unread ? "border-teal/35 bg-teal-soft/25" : "border-line bg-surface",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {unread && <span className="size-2 rounded-full bg-teal" aria-label="خوانده‌نشده" />}
                  <Badge tone={NOTIFICATION_TYPE_TONE[n.type]}>{NOTIFICATION_TYPE_LABELS[n.type]}</Badge>
                  <span className="text-xs text-soft">{formatJalaliDate(n.createdAt, true)}</span>
                  {n.actor?.username && (
                    <span className="text-xs text-soft">
                      توسط <bdi className="font-bold">{n.actor.username}</bdi>
                    </span>
                  )}
                </div>
                <p className="mt-2.5 font-extrabold">{n.title}</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-7 text-soft">{n.message}</p>
                <div className="mt-3 flex flex-wrap items-center gap-1">
                  {n.link && (
                    <Link
                      href={n.link}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-bold text-teal hover:bg-sunken"
                    >
                      <ExternalLink className="size-4" aria-hidden="true" />
                      مشاهده
                    </Link>
                  )}
                  {unread && <MarkNotificationReadButton id={n.id} title={n.title} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-8">
        <Pagination base="/admin/notifications" params={{ filter: unreadOnly ? "unread" : undefined }} page={page} totalPages={totalPages} />
      </div>
    </>
  );
}
