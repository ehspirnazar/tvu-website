import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Breadcrumb, EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { Button, ButtonLink } from "@/components/ui/button";
import { EventCard } from "@/components/content/event-card";
import { listPublicEvents } from "@/services/public-events.service";
import { getPublicSiteSettings } from "@/services/public-settings.service";
import { first, pageCount, parsePage } from "@/lib/utils/pagination";
import { toFa } from "@/lib/utils/persian";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "رویدادها",
  description: "کارگاه‌ها، همایش‌ها و رویدادهای دانشگاه ملی مهارت",
  alternates: { canonical: "/events" },
  openGraph: {
    title: "رویدادها | دانشگاه ملی مهارت",
    description: "کارگاه‌ها، همایش‌ها و رویدادهای دانشگاه ملی مهارت",
    url: "/events",
    images: [{ url: "/images/og-cover.png", width: 1200, height: 630, alt: "دانشگاه ملی مهارت" }],
  },
};

const PAGE_SIZE = 9;

export default async function EventsListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = first(sp.q)?.trim().slice(0, 100) || undefined;
  const page = parsePage(sp.page);

  const [{ items, total }, settings] = await Promise.all([
    listPublicEvents({ q, page, pageSize: PAGE_SIZE }),
    getPublicSiteSettings(),
  ]);
  const eventItems = items.map((item) => ({
    ...item,
    image: item.image ?? settings.defaultNewsImageUrl,
  }));
  const totalPages = pageCount(total, PAGE_SIZE);
  const filtered = !!q;

  return (
    <div className="container-page pb-16 pt-8 sm:pb-20 sm:pt-12">
      <Breadcrumb items={[{ label: "خانه", href: "/" }, { label: "رویدادها" }]} />

      <header className="mt-7 max-w-3xl">
        <p className="type-eyebrow mb-3">تقویم دانشگاه</p>
        <h1 className="type-h1">رویدادها</h1>
        <p className="type-lead mt-3">
          کارگاه‌ها، همایش‌ها، نشست‌ها و برنامه‌های آموزشی دانشگاه ملی مهارت؛ به ترتیب تاریخ برگزاری.
        </p>
      </header>

      <form role="search" className="mt-9 flex w-full max-w-xl gap-2">
        <label htmlFor="events-q" className="sr-only">
          جست‌وجو در رویدادها
        </label>
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-soft"
            aria-hidden="true"
          />
          <input
            id="events-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="عنوان، مکان یا متن رویداد…"
            className="field-control h-12 ps-11 pe-4"
          />
        </div>
        <Button type="submit" className="h-12 px-6">
          جست‌وجو
        </Button>
      </form>

      <div className="mt-8 flex items-center justify-between gap-4 border-b border-line pb-3">
        <p className="text-sm text-soft" aria-live="polite">
          {toFa(total)} رویداد{filtered ? " با فیلتر انتخابی" : ""} یافت شد.
        </p>
        {filtered && (
          <Link href="/events" className="text-xs font-bold text-teal transition-colors hover:text-ink">
            پاک کردن جست‌وجو
          </Link>
        )}
      </div>

      <div className="mt-7">
        {eventItems.length === 0 ? (
          <EmptyState
            title={filtered ? "نتیجه‌ای پیدا نشد" : "هنوز رویدادی منتشر نشده است"}
            description={
              filtered
                ? "عبارت جست‌وجو را تغییر دهید."
                : "پس از انتشار اولین رویداد در پنل مدیریت، اینجا نمایش داده می‌شود."
            }
            action={
              filtered ? (
                <ButtonLink href="/events" variant="secondary">
                  پاک کردن جست‌وجو
                </ButtonLink>
              ) : undefined
            }
          />
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {eventItems.map((item) => (
              <li key={item.id}>
                <EventCard item={item} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-12">
        <Pagination base="/events" params={{ q }} page={page} totalPages={totalPages} />
      </div>
    </div>
  );
}
