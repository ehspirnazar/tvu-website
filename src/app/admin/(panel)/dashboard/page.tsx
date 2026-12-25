import type { Metadata } from "next";
import Link from "next/link";
import { Activity, FileEdit, FilePlus2, FileText, Globe2, History } from "lucide-react";
import { PageTitle } from "@/components/admin/page-title";
import { ACTION_LABEL, ACTION_TONE, ENTITY_LABEL } from "@/components/admin/audit";
import { Badge, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/session";
import { getDashboardStats } from "@/services/admin-news.service";
import { formatJalaliDate, toFa } from "@/lib/utils/persian";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "داشبورد" };

export default async function DashboardPage() {
  const admin = await requireAdmin();
  const demo = isDemoMode();
  const s = await getDashboardStats();
  const cards = [
    { label: "کل اخبار", value: s.total, icon: FileText, href: "/admin/news" },
    { label: "منتشرشده", value: s.published, icon: Globe2, href: "/admin/news?status=PUBLISHED" },
    { label: "پیش‌نویس", value: s.drafts, icon: FileEdit, href: "/admin/news?status=DRAFT" },
    { label: "فعالیت‌های ۷ روز اخیر", value: s.recentActivityCount, icon: Activity, href: "/admin/logs" },
  ];
  return (
    <>
      <PageTitle
        title={`سلام، ${admin.username}`}
        description={
          demo
            ? "نمای نمایشی از وضعیت محتوای نمونه؛ داده‌ها ثابت و فقط‌خواندنی هستند."
            : "خلاصه‌ای از وضعیت محتوای سایت و آخرین تغییرات."
        }
        actions={
          demo ? undefined : (
            <ButtonLink href="/admin/news/new">
              <FilePlus2 className="size-5" aria-hidden="true" />
              خبر جدید
            </ButtonLink>
          )
        }
      />

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, href }) => (
          <li key={label}>
            <Link href={href} className="flex items-center justify-between rounded-[var(--radius-card)] border border-line bg-surface p-5 transition-colors hover:border-ink/30">
              <span>
                <span className="block text-sm font-semibold text-soft">{label}</span>
                <span className="mt-1 block text-4xl font-black">{toFa(value)}</span>
              </span>
              <span className="flex size-12 items-center justify-center rounded-xl bg-teal-soft text-teal"><Icon className="size-6" aria-hidden="true" /></span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="rounded-[var(--radius-card)] border border-line bg-surface lg:col-span-2" aria-labelledby="recent">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 id="recent" className="font-extrabold">آخرین تغییرات ثبت‌شده</h2>
            <Link href="/admin/logs" className="text-sm font-bold text-teal hover:underline">همه گزارش‌ها</Link>
          </div>
          {s.recentLogs.length === 0 ? (
            <div className="p-5"><EmptyState title="هنوز فعالیتی ثبت نشده است" /></div>
          ) : (
            <ul className="divide-y divide-line">
              {s.recentLogs.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3.5 text-sm">
                  <Badge tone={ACTION_TONE[l.action]}>{ACTION_LABEL[l.action]}</Badge>
                  <span className="min-w-0 flex-1 font-semibold">{l.description}</span>
                  <span className="text-xs text-soft">{ENTITY_LABEL[l.entityType] ?? l.entityType} · <bdi>{l.actor.username}</bdi> · {formatJalaliDate(l.createdAt, true)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3 rounded-[var(--radius-card)] border border-line bg-surface p-5" aria-labelledby="shortcuts">
          <h2 id="shortcuts" className="font-extrabold">میانبرها</h2>
          <ul className="space-y-2 text-sm font-bold">
            {!demo && (
              <li><Link className="flex items-center gap-2 rounded-lg px-3 py-2.5 hover:bg-sunken" href="/admin/news/new"><FilePlus2 className="size-4 text-teal" aria-hidden="true" />ایجاد خبر جدید</Link></li>
            )}
            <li><Link className="flex items-center gap-2 rounded-lg px-3 py-2.5 hover:bg-sunken" href="/admin/news?status=DRAFT"><FileEdit className="size-4 text-teal" aria-hidden="true" />پیش‌نویس‌ها ({toFa(s.drafts)})</Link></li>
            <li><Link className="flex items-center gap-2 rounded-lg px-3 py-2.5 hover:bg-sunken" href="/admin/logs"><History className="size-4 text-teal" aria-hidden="true" />گزارش فعالیت‌ها</Link></li>
            {demo && (
              <>
                <li><Link className="flex items-center gap-2 rounded-lg px-3 py-2.5 hover:bg-sunken" href="/news"><FileText className="size-4 text-teal" aria-hidden="true" />اخبار عمومی</Link></li>
                <li><Link className="flex items-center gap-2 rounded-lg px-3 py-2.5 hover:bg-sunken" href="/announcements"><FileText className="size-4 text-teal" aria-hidden="true" />اطلاعیه‌های عمومی</Link></li>
                <li><Link className="flex items-center gap-2 rounded-lg px-3 py-2.5 hover:bg-sunken" href="/events"><FileText className="size-4 text-teal" aria-hidden="true" />رویدادهای عمومی</Link></li>
              </>
            )}
            <li><a className="flex items-center gap-2 rounded-lg px-3 py-2.5 hover:bg-sunken" href="/" target="_blank" rel="noopener noreferrer"><Globe2 className="size-4 text-teal" aria-hidden="true" />مشاهده وب‌سایت</a></li>
          </ul>
          <p className="border-t border-line pt-3 text-xs text-soft">خبر ویژه‌ی منتشرشده: {toFa(s.featured)} مورد</p>
        </section>
      </div>
    </>
  );
}
