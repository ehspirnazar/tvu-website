import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Breadcrumb, EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { Button, ButtonLink } from "@/components/ui/button";
import { AnnouncementCard } from "@/components/content/announcement-card";
import { listPublicAnnouncements } from "@/services/public-announcements.service";
import { getPublicSiteSettings } from "@/services/public-settings.service";
import { first, pageCount, parsePage } from "@/lib/utils/pagination";
import { toFa } from "@/lib/utils/persian";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "اطلاعیه‌ها",
  description: "اطلاعیه‌های رسمی و آموزشی دانشگاه ملی مهارت",
  alternates: { canonical: "/announcements" },
  openGraph: {
    title: "اطلاعیه‌ها | دانشگاه ملی مهارت",
    description: "اطلاعیه‌های رسمی و آموزشی دانشگاه ملی مهارت",
    url: "/announcements",
    images: [{ url: "/images/og-cover.png", width: 1200, height: 630, alt: "دانشگاه ملی مهارت" }],
  },
};

const PAGE_SIZE = 9;

export default async function AnnouncementsListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = first(sp.q)?.trim().slice(0, 100) || undefined;
  const page = parsePage(sp.page);

  const [{ items, total }, settings] = await Promise.all([
    listPublicAnnouncements({ q, page, pageSize: PAGE_SIZE }),
    getPublicSiteSettings(),
  ]);
  const announcementItems = items.map((item) => ({
    ...item,
    image: item.image ?? settings.defaultNewsImageUrl,
  }));
  const totalPages = pageCount(total, PAGE_SIZE);
  const filtered = !!q;

  return (
    <div className="container-page pb-16 pt-8 sm:pb-20 sm:pt-12">
      <Breadcrumb items={[{ label: "خانه", href: "/" }, { label: "اطلاعیه‌ها" }]} />

      <header className="mt-7 max-w-3xl">
        <p className="type-eyebrow mb-3">اطلاع‌رسانی دانشگاه</p>
        <h1 className="type-h1">اطلاعیه‌ها</h1>
        <p className="type-lead mt-3">
          اطلاعیه‌های رسمی، آموزشی و فراخوان‌های دانشگاه ملی مهارت؛ اطلاعیه‌های منقضی‌شده به‌طور خودکار از این فهرست برداشته می‌شوند.
        </p>
      </header>

      <form role="search" className="mt-9 flex w-full max-w-xl gap-2">
        <label htmlFor="announcements-q" className="sr-only">
          جست‌وجو در اطلاعیه‌ها
        </label>
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-soft"
            aria-hidden="true"
          />
          <input
            id="announcements-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="عنوان یا متن اطلاعیه…"
            className="field-control h-12 ps-11 pe-4"
          />
        </div>
        <Button type="submit" className="h-12 px-6">
          جست‌وجو
        </Button>
      </form>

      <div className="mt-8 flex items-center justify-between gap-4 border-b border-line pb-3">
        <p className="text-sm text-soft" aria-live="polite">
          {toFa(total)} اطلاعیه{filtered ? " با فیلتر انتخابی" : ""} یافت شد.
        </p>
        {filtered && (
          <Link href="/announcements" className="text-xs font-bold text-teal transition-colors hover:text-ink">
            پاک کردن جست‌وجو
          </Link>
        )}
      </div>

      <div className="mt-7">
        {announcementItems.length === 0 ? (
          <EmptyState
            title={filtered ? "نتیجه‌ای پیدا نشد" : "هنوز اطلاعیه‌ای منتشر نشده است"}
            description={
              filtered
                ? "عبارت جست‌وجو را تغییر دهید."
                : "پس از انتشار اولین اطلاعیه در پنل مدیریت، اینجا نمایش داده می‌شود."
            }
            action={
              filtered ? (
                <ButtonLink href="/announcements" variant="secondary">
                  پاک کردن جست‌وجو
                </ButtonLink>
              ) : undefined
            }
          />
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {announcementItems.map((item) => (
              <li key={item.id}>
                <AnnouncementCard item={item} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-12">
        <Pagination base="/announcements" params={{ q }} page={page} totalPages={totalPages} />
      </div>
    </div>
  );
}
