import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2, Pencil, Pin, Search } from "lucide-react";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { DeleteEntryButton } from "@/components/admin/delete-entry-button";
import { ANNOUNCEMENT_PRIORITY_META, CONTENT_STATUS_META } from "@/components/admin/content-status";
import { Badge, EmptyState } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { requireAdmin } from "@/lib/auth/session";
import { ADMIN_ENTRY_PAGE_SIZE, listAdminEntries } from "@/services/admin-content.service";
import { first, pageCount, parsePage } from "@/lib/utils/pagination";
import { formatJalaliDate, toFa } from "@/lib/utils/persian";
import { NEWS_STATUSES, type NewsStatus } from "@/models/enums";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "اطلاعیه‌ها" };

export default async function AdminAnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (isDemoMode()) return <DemoUnavailable title="اطلاعیه‌ها" />;
  await requireAdmin();
  const sp = await searchParams;
  const q = first(sp.q)?.trim().slice(0, 100) || undefined;
  const rawStatus = first(sp.status);
  const status: NewsStatus | undefined = NEWS_STATUSES.find((s) => s === rawStatus);
  const page = parsePage(sp.page);
  const { items, total } = await listAdminEntries("announcements", { q, status, page });
  const totalPages = pageCount(total, ADMIN_ENTRY_PAGE_SIZE);

  return (
    <>
      <PageTitle
        title="اطلاعیه‌ها"
        description={`${toFa(total)} اطلاعیه${q || status ? " (با فیلتر)" : ""}`}
        actions={
          <ButtonLink href="/admin/announcements/new">
            <FilePlus2 className="size-5" aria-hidden="true" />
            اطلاعیه جدید
          </ButtonLink>
        }
      />

      <form role="search" className="mb-6 flex flex-wrap gap-3">
        <label htmlFor="q" className="sr-only">جست‌وجو</label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="جست‌وجو در عنوان، شناسه یا خلاصه…"
          className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3.5 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30 sm:min-w-64"
        />
        <label htmlFor="status" className="sr-only">وضعیت</label>
        <select id="status" name="status" defaultValue={status ?? ""} className="h-11 rounded-lg border border-line bg-surface px-3 focus:border-ring focus:outline-none">
          <option value="">همه وضعیت‌ها</option>
          {NEWS_STATUSES.map((s) => (
            <option key={s} value={s}>{CONTENT_STATUS_META[s].label}</option>
          ))}
        </select>
        <Button type="submit"><Search className="size-4" aria-hidden="true" />اعمال</Button>
        {(q || status) && <ButtonLink href="/admin/announcements" variant="ghost">پاک کردن</ButtonLink>}
      </form>

      {items.length === 0 ? (
        <EmptyState
          title={q || status ? "اطلاعیه‌ای با این فیلتر پیدا نشد" : "هنوز اطلاعیه‌ای ثبت نشده است"}
          description="با دکمه «اطلاعیه جدید» اولین اطلاعیه را بسازید."
          action={<ButtonLink href="/admin/announcements/new">اطلاعیه جدید</ButtonLink>}
        />
      ) : (
        <div className="relative overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[46rem] text-sm">
            <caption className="sr-only">فهرست اطلاعیه‌ها</caption>
            <thead className="bg-sunken text-soft">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-bold">عنوان</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">اولویت</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">وضعیت</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">انقضا</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">آخرین ویرایش</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((n) => {
                const priority = n.priority ?? "normal";
                return (
                  <tr key={n.id} className="align-middle">
                    <td className="max-w-sm px-4 py-3.5">
                      <Link href={`/admin/announcements/${n.id}`} className="font-bold hover:text-teal">{n.title}</Link>
                      <span className="ltr mt-0.5 block truncate text-xs text-soft">/announcements/{n.slug}</span>
                      {n.isPinned && (
                        <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-amber-ink">
                          <Pin className="size-3.5" aria-hidden="true" />
                          سنجاق‌شده
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={ANNOUNCEMENT_PRIORITY_META[priority].tone}>{ANNOUNCEMENT_PRIORITY_META[priority].label}</Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={CONTENT_STATUS_META[n.status].tone}>{CONTENT_STATUS_META[n.status].label}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-soft">
                      {n.expiresAt ? formatJalaliDate(n.expiresAt, true) : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-soft">
                      {formatJalaliDate(n.updatedAt, true)}
                      <span className="block text-xs">توسط <bdi>{n.updatedBy.username}</bdi></span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="flex flex-wrap items-center gap-1">
                        <ButtonLink href={`/admin/announcements/${n.id}`} variant="ghost" size="sm">
                          <Pencil className="size-4" aria-hidden="true" />
                          ویرایش
                        </ButtonLink>
                        <DeleteEntryButton kind="announcements" id={n.id} title={n.title} />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-8">
        <Pagination base="/admin/announcements" params={{ q, status }} page={page} totalPages={totalPages} />
      </div>
    </>
  );
}
