import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react";
import type { AuditAction } from "@/models/enums";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { ACTION_LABEL, ACTION_TONE, ENTITY_LABEL } from "@/components/admin/audit";
import { LogDetails } from "@/components/admin/log-details";
import { Badge, EmptyState } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { requireAdmin } from "@/lib/auth/session";
import { LOG_PAGE_SIZE, listAuditLogs } from "@/services/logs.service";
import { first, pageCount, parsePage } from "@/lib/utils/pagination";
import { formatJalaliDate, toFa } from "@/lib/utils/persian";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "گزارش فعالیت‌ها" };

const ACTIONS: AuditAction[] = ["CREATE", "UPDATE", "DELETE", "LOGIN", "LOGOUT", "MEDIA_UPLOAD", "MEDIA_DELETE", "SETTINGS_UPDATE"];

export default async function LogsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (isDemoMode()) return <DemoUnavailable title="گزارش فعالیت‌ها" />;
  await requireAdmin();
  const sp = await searchParams;
  const rawAction = first(sp.action);
  const action = ACTIONS.find((a) => a === rawAction);
  const order = first(sp.order) === "asc" ? "asc" : "desc";
  const page = parsePage(sp.page);
  const { items, total } = await listAuditLogs({ action, order, page });
  const totalPages = pageCount(total, LOG_PAGE_SIZE);

  const orderHref = () => {
    const p = new URLSearchParams();
    if (action) p.set("action", action);
    if (order === "desc") p.set("order", "asc");
    const s = p.toString();
    return s ? `/admin/logs?${s}` : "/admin/logs";
  };

  return (
    <>
      <PageTitle title="گزارش فعالیت‌ها" description={`${toFa(total)} رویداد ثبت‌شده — این گزارش فقط‌خواندنی است و از پنل قابل ویرایش یا حذف نیست.`} />

      <form role="search" className="mb-6 flex flex-wrap items-center gap-3">
        <label htmlFor="action" className="sr-only">نوع فعالیت</label>
        <select id="action" name="action" defaultValue={action ?? ""} className="h-11 rounded-lg border border-line bg-surface px-3 focus:border-ring focus:outline-none">
          <option value="">همه فعالیت‌ها</option>
          {ACTIONS.map((a) => <option key={a} value={a}>{ACTION_LABEL[a]}</option>)}
        </select>
        {order === "asc" && <input type="hidden" name="order" value="asc" />}
        <Button type="submit">اعمال فیلتر</Button>
        {action && <ButtonLink href="/admin/logs" variant="ghost">پاک کردن</ButtonLink>}
        <Link href={orderHref()} className="ms-auto inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-bold hover:border-ink/40">
          {order === "desc" ? <ArrowDownWideNarrow className="size-4" aria-hidden="true" /> : <ArrowUpNarrowWide className="size-4" aria-hidden="true" />}
          {order === "desc" ? "جدیدترین اول" : "قدیمی‌ترین اول"}
        </Link>
      </form>

      {items.length === 0 ? (
        <EmptyState title="فعالیتی با این فیلتر ثبت نشده است" />
      ) : (
        <div className="relative overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[52rem] text-sm">
            <caption className="sr-only">گزارش فعالیت‌های مدیریتی</caption>
            <thead className="bg-sunken text-soft">
              <tr>
                {["کاربر", "عملیات", "بخش", "شناسه رکورد", "توضیحات", "تاریخ و ساعت", ""].map((h, i) => (
                  <th key={i} scope="col" className="px-4 py-3 text-start font-bold">{h || <span className="sr-only">جزئیات</span>}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3"><bdi className="font-bold">{l.actor.username}</bdi></td>
                  <td className="px-4 py-3"><Badge tone={ACTION_TONE[l.action]}>{ACTION_LABEL[l.action]}</Badge></td>
                  <td className="px-4 py-3">{ENTITY_LABEL[l.entityType] ?? l.entityType}</td>
                  <td className="ltr px-4 py-3 text-xs text-soft">{l.entityId ?? "—"}</td>
                  <td className="max-w-xs px-4 py-3">{l.description}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-soft">{formatJalaliDate(l.createdAt, true)}</td>
                  <td className="px-4 py-3">
                    <LogDetails description={l.description} ipAddress={l.ipAddress} before={l.beforeData} after={l.afterData} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-8">
        <Pagination base="/admin/logs" params={{ action, order: order === "asc" ? "asc" : undefined }} page={page} totalPages={totalPages} />
      </div>
    </>
  );
}
