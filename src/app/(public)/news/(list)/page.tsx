import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Breadcrumb, EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { NewsCard } from "@/components/news/news-card";
import { ButtonLink, Button } from "@/components/ui/button";
import { listCategoriesWithCounts, listPublishedNews } from "@/services/news.service";
import { getPublicSiteSettings } from "@/services/public-settings.service";
import { first, pageCount, parsePage } from "@/lib/utils/pagination";
import { toFa } from "@/lib/utils/persian";
import { cn } from "@/lib/utils/cn";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "اخبار و اطلاعیه‌ها",
  description: "آخرین اخبار و اطلاعیه‌های دانشگاه ملی مهارت",
  alternates: { canonical: "/news" },
  openGraph: {
    title: "اخبار و اطلاعیه‌ها | دانشگاه ملی مهارت",
    description: "آخرین اخبار و اطلاعیه‌های دانشگاه ملی مهارت",
    url: "/news",
    images: [{ url: "/images/og-cover.png", width: 1200, height: 630, alt: "دانشگاه ملی مهارت" }],
  },
};

const PAGE_SIZE = 9;

export default async function NewsListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = first(sp.q)?.trim().slice(0, 100) || undefined;
  const category = first(sp.category) || undefined;
  const page = parsePage(sp.page);

  const [{ items, total }, categories, settings] = await Promise.all([
    listPublishedNews({ q, category, page, pageSize: PAGE_SIZE }),
    listCategoriesWithCounts(),
    getPublicSiteSettings(),
  ]);
  const newsItems = items.map((n) => ({
    ...n,
    image: n.image ?? settings.defaultNewsImageUrl,
  }));
  const totalPages = pageCount(total, PAGE_SIZE);
  const filtered = !!(q || category);
  const allCount = categories.reduce((sum, c) => sum + c.count, 0);

  const chip = (active: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
      active
        ? "border-brand bg-brand text-brand-fg"
        : "border-line bg-surface text-ink hover:border-line-strong hover:bg-sunken",
    );
  const catHref = (slug?: string) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (slug) p.set("category", slug);
    const s = p.toString();
    return s ? `/news?${s}` : "/news";
  };

  return (
    <div className="container-page pb-16 pt-8 sm:pb-20 sm:pt-12">
      <Breadcrumb items={[{ label: "خانه", href: "/" }, { label: "اخبار و اطلاعیه‌ها" }]} />

      <header className="mt-7 max-w-3xl">
        <p className="type-eyebrow mb-3">آرشیو اخبار</p>
        <h1 className="type-h1">اخبار و اطلاعیه‌ها</h1>
        <p className="type-lead mt-3">
          آخرین رویدادها، اطلاعیه‌های آموزشی و فراخوان‌های دانشگاه ملی مهارت.
        </p>
      </header>

      <div className="mt-9 flex flex-col gap-5 lg:mt-10">
        <form role="search" className="flex w-full max-w-xl gap-2">
          {category && <input type="hidden" name="category" value={category} />}
          <label htmlFor="news-q" className="sr-only">
            جست‌وجو در اخبار
          </label>
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-soft"
              aria-hidden="true"
            />
            <input
              id="news-q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="عنوان یا خلاصه خبر…"
              className="field-control h-12 ps-11 pe-4"
            />
          </div>
          <Button type="submit" className="h-12 px-6">
            جست‌وجو
          </Button>
        </form>

        <div className="flex items-center gap-2.5">
          <span className="hidden shrink-0 text-xs font-bold text-soft sm:inline">دسته‌بندی:</span>
          <ul
            className="scrollbar-none -mx-5 flex w-[calc(100%+2.5rem)] gap-2 overflow-x-auto px-5 py-0.5 sm:mx-0 sm:w-auto sm:flex-wrap sm:px-0"
            aria-label="دسته‌بندی‌ها"
          >
            <li>
              <Link href={catHref()} aria-current={!category ? "true" : undefined} className={chip(!category)}>
                همه
                <span className="text-xs font-medium opacity-75">{toFa(allCount)}</span>
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={catHref(c.slug)}
                  aria-current={category === c.slug ? "true" : undefined}
                  className={chip(category === c.slug)}
                >
                  {c.name}
                  <span className="text-xs font-medium opacity-75">{toFa(c.count)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between gap-4 border-b border-line pb-3">
        <p className="text-sm text-soft" aria-live="polite">
          {toFa(total)} خبر{filtered ? " با فیلتر انتخابی" : ""} یافت شد.
        </p>
        {filtered && (
          <Link href="/news" className="text-xs font-bold text-teal transition-colors hover:text-ink">
            پاک کردن فیلترها
          </Link>
        )}
      </div>

      <div className="mt-7">
        {newsItems.length === 0 ? (
          <EmptyState
            title={filtered ? "نتیجه‌ای پیدا نشد" : "هنوز خبری منتشر نشده است"}
            description={
              filtered
                ? "عبارت جست‌وجو یا دسته‌بندی را تغییر دهید."
                : "پس از انتشار اولین خبر در پنل مدیریت، اینجا نمایش داده می‌شود."
            }
            action={
              filtered ? (
                <ButtonLink href="/news" variant="secondary">
                  پاک کردن فیلترها
                </ButtonLink>
              ) : undefined
            }
          />
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {newsItems.map((n) => (
              <li key={n.id}>
                <NewsCard item={n} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-12">
        <Pagination base="/news" params={{ q, category }} page={page} totalPages={totalPages} />
      </div>
    </div>
  );
}
