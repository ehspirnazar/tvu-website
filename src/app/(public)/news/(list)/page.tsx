import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Breadcrumb, EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { NewsCard } from "@/components/news/news-card";
import { ButtonLink, Button } from "@/components/ui/button";
import { listCategoriesWithCounts, listPublishedNews } from "@/services/news.service";
import { first, pageCount, parsePage } from "@/lib/utils/pagination";
import { toFa } from "@/lib/utils/persian";
import { cn } from "@/lib/utils/cn";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "اخبار و اطلاعیه‌ها", description: "آخرین اخبار و اطلاعیه‌های دانشگاه ملی مهارت" };

const PAGE_SIZE = 9;

export default async function NewsListPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = first(sp.q)?.trim().slice(0, 100) || undefined;
  const category = first(sp.category) || undefined;
  const page = parsePage(sp.page);

  const [{ items, total }, categories] = await Promise.all([
    listPublishedNews({ q, category, page, pageSize: PAGE_SIZE }),
    listCategoriesWithCounts(),
  ]);
  const totalPages = pageCount(total, PAGE_SIZE);
  const filtered = !!(q || category);

  const chip = (active: boolean) =>
    cn("rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors", active ? "border-brand bg-brand text-brand-fg" : "border-line bg-surface hover:border-ink/40");
  const catHref = (slug?: string) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (slug) p.set("category", slug);
    const s = p.toString();
    return s ? `/news?${s}` : "/news";
  };

  return (
    <div className="container-page py-10 sm:py-14">
      <Breadcrumb items={[{ label: "خانه", href: "/" }, { label: "اخبار و اطلاعیه‌ها" }]} />
      <h1 className="mt-5 text-4xl font-black">اخبار و اطلاعیه‌ها</h1>

      <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <form role="search" className="flex w-full max-w-lg gap-2">
          {category && <input type="hidden" name="category" value={category} />}
          <label htmlFor="news-q" className="sr-only">جست‌وجو در اخبار</label>
          <input
            id="news-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="عنوان یا خلاصه خبر…"
            className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3.5 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
          />
          <Button type="submit"><Search className="size-4" aria-hidden="true" />جست‌وجو</Button>
        </form>
        <ul className="flex flex-wrap gap-2" aria-label="دسته‌بندی‌ها">
          <li><Link href={catHref()} className={chip(!category)}>همه</Link></li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={catHref(c.slug)} aria-current={category === c.slug ? "true" : undefined} className={chip(category === c.slug)}>
                {c.name} <span className="text-xs opacity-70">{toFa(c.count)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-6 text-sm text-soft" aria-live="polite">
        {toFa(total)} خبر{filtered ? " با فیلتر انتخابی" : ""} یافت شد.
      </p>

      <div className="mt-6">
        {items.length === 0 ? (
          <EmptyState
            title={filtered ? "نتیجه‌ای پیدا نشد" : "هنوز خبری منتشر نشده است"}
            description={filtered ? "عبارت جست‌وجو یا دسته‌بندی را تغییر دهید." : "پس از انتشار اولین خبر در پنل مدیریت، اینجا نمایش داده می‌شود."}
            action={filtered ? <ButtonLink href="/news" variant="secondary">پاک کردن فیلترها</ButtonLink> : undefined}
          />
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((n) => (
              <li key={n.id}><NewsCard item={n} /></li>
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
