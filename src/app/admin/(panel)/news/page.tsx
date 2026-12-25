import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, FilePlus2, Pencil, Search, Star } from "lucide-react";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { DeleteNewsButton } from "@/components/admin/delete-news-button";
import { Badge, EmptyState } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { requireAdmin } from "@/lib/auth/session";
import { ADMIN_PAGE_SIZE, listAdminNews } from "@/services/admin-news.service";
import { first, pageCount, parsePage } from "@/lib/utils/pagination";
import { formatJalaliDate, toFa } from "@/lib/utils/persian";
import { NEWS_STATUSES, type NewsStatus } from "@/models/enums";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "مدیریت اخبار" };

const STATUS_META: Record<NewsStatus, { label: string; tone: "success" | "amber" | "teal" | "danger" }> = {
  DRAFT: { label: "پیش‌نویس", tone: "amber" },
  PENDING_REVIEW: { label: "در انتظار بررسی", tone: "teal" },
  PUBLISHED: { label: "منتشرشده", tone: "success" },
  REJECTED: { label: "رد شده", tone: "danger" },
};

export default async function AdminNewsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (isDemoMode()) return <DemoUnavailable title="مدیریت اخبار" />;
  await requireAdmin();
  const sp = await searchParams;
  const q = first(sp.q)?.trim().slice(0, 100) || undefined;
  const rawStatus = first(sp.status);
  const status: NewsStatus | undefined = NEWS_STATUSES.find((s) => s === rawStatus);
  const page = parsePage(sp.page);
  const { items, total } = await listAdminNews({ q, status, page });
  const totalPages = pageCount(total, ADMIN_PAGE_SIZE);

  return (
    <>
      <PageTitle
        title="مدیریت اخبار"
        description={`${toFa(total)} خبر${q || status ? " (با فیلتر)" : ""}`}
        actions={<ButtonLink href="/admin/news/new"><FilePlus2 className="size-5" aria-hidden="true" />خبر جدید</ButtonLink>}
      />

      <form role="search" className="mb-6 flex flex-wrap gap-3">
        <label htmlFor="q" className="sr-only">جست‌وجو</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder="جست‌وجو در عنوان، شناسه یا خلاصه…" className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3.5 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30 sm:min-w-64" />
        <label htmlFor="status" className="sr-only">وضعیت</label>
        <select id="status" name="status" defaultValue={status ?? ""} className="h-11 rounded-lg border border-line bg-surface px-3 focus:border-ring focus:outline-none">
          <option value="">همه وضعیت‌ها</option>
          {NEWS_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_META[s].label}</option>
          ))}
        </select>
        <Button type="submit"><Search className="size-4" aria-hidden="true" />اعمال</Button>
        {(q || status) && <ButtonLink href="/admin/news" variant="ghost">پاک کردن</ButtonLink>}
      </form>

      {items.length === 0 ? (
        <EmptyState
          title={q || status ? "خبری با این فیلتر پیدا نشد" : "هنوز خبری ثبت نشده است"}
          description="با دکمه «خبر جدید» اولین خبر را بسازید."
          action={<ButtonLink href="/admin/news/new">خبر جدید</ButtonLink>}
        />
      ) : (
        <div className="relative overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[44rem] text-sm">
            <caption className="sr-only">فهرست اخبار</caption>
            <thead className="bg-sunken text-start text-soft">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-bold">عنوان</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">دسته</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">وضعیت</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">آخرین ویرایش</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((n) => (
                <tr key={n.id} className="align-middle">
                  <td className="max-w-sm px-4 py-3.5">
                    <Link href={`/admin/news/${n.id}`} className="font-bold hover:text-teal">{n.title}</Link>
                    <span className="ltr mt-0.5 block truncate text-xs text-soft">/news/{n.slug}</span>
                  </td>
                  <td className="px-4 py-3.5"><Badge>{n.category.name}</Badge></td>
                  <td className="px-4 py-3.5">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={STATUS_META[n.status].tone}>{STATUS_META[n.status].label}</Badge>
                      {n.isFeatured && <span title="خبر ویژه"><Star className="size-4 fill-amber text-amber" aria-label="خبر ویژه" /></span>}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-soft">
                    {formatJalaliDate(n.updatedAt, true)}
                    <span className="block text-xs">توسط <bdi>{n.updatedBy.username}</bdi></span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="flex flex-wrap items-center gap-1">
                      <ButtonLink href={`/admin/news/${n.id}`} variant="ghost" size="sm"><Pencil className="size-4" aria-hidden="true" />ویرایش</ButtonLink>
                      {n.status === "PUBLISHED" && (
                        <ButtonLink href={`/news/${n.slug}`} external variant="ghost" size="sm"><ExternalLink className="size-4" aria-hidden="true" />مشاهده</ButtonLink>
                      )}
                      <DeleteNewsButton id={n.id} title={n.title} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-8">
        <Pagination base="/admin/news" params={{ q, status }} page={page} totalPages={totalPages} />
      </div>
    </>
  );
}
