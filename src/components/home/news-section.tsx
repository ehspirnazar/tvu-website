import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { NewsListItem } from "@/services/news.service";
import { EmptyState, Badge } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { formatJalaliDate, toFa } from "@/lib/utils/persian";
import { NewsImage } from "@/components/news/news-image";
import { SectionHeading } from "./section-heading";

export function NewsSection({
  items,
  sectionImageUrl = null,
}: {
  items: NewsListItem[];
  sectionImageUrl?: string | null;
}) {
  const [lead, ...rest] = items;
  return (
    <section id="news" aria-labelledby="news-title" className="container-page pt-20 sm:pt-24">
      <SectionHeading
        id="news-title"
        title="اخبار و اطلاعیه‌ها"
        note="آخرین رویدادها، اطلاعیه‌های آموزشی و فراخوان‌های دانشگاه؛ مستقیم از پایگاه داده."
        dimension={items.length ? `${toFa(items.length)} مورد اخیر` : undefined}
      />
      {sectionImageUrl && (
        <div
          data-testid="section-image-news"
          className="reveal-up mb-6 overflow-hidden rounded-2xl border border-line bg-sunken"
        >
          <NewsImage src={sectionImageUrl} alt="" className="aspect-[21/7] w-full" />
        </div>
      )}
      {!lead ? (
        <EmptyState
          title="هنوز خبری منتشر نشده است"
          description="پس از انتشار اولین خبر از پنل مدیریت، اینجا نمایش داده می‌شود."
          action={
            <ButtonLink href="/admin/login" variant="secondary">
              ورود به پنل مدیریت
            </ButtonLink>
          }
        />
      ) : (
        <div className="reveal-up grid gap-6 lg:grid-cols-12 lg:gap-8">
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift lg:col-span-7">
            <Link
              href={`/news/${lead.slug}`}
              className="block overflow-hidden bg-sunken"
              tabIndex={-1}
              aria-hidden="true"
            >
              <NewsImage
                src={lead.image}
                className="aspect-[16/9] w-full transition-transform duration-500 group-hover:scale-[1.025]"
              />
            </Link>
            <div className="flex flex-1 flex-col gap-3 p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2.5 text-sm text-soft">
                {lead.isFeatured && <Badge tone="amber">خبر ویژه</Badge>}
                <Badge tone="teal">{lead.category.name}</Badge>
                {lead.publishedAt && (
                  <time dateTime={lead.publishedAt.toISOString()}>{formatJalaliDate(lead.publishedAt)}</time>
                )}
              </div>
              <h3 className="text-2xl font-black leading-[1.65] sm:text-[1.7rem]">
                <Link href={`/news/${lead.slug}`} className="transition-colors hover:text-teal">
                  {lead.title}
                </Link>
              </h3>
              <p className="leading-8 text-soft">{lead.excerpt}</p>
              <Link
                href={`/news/${lead.slug}`}
                className="mt-auto inline-flex items-center gap-2 pt-2 text-sm font-bold text-teal"
              >
                مشاهده جزئیات
                <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </article>

          <div className="flex flex-col lg:col-span-5">
            {rest.length > 0 && (
              <div className="flex flex-col">
                {rest.map((n, i) => (
                  <article
                    key={n.id}
                    className="group flex gap-4 border-b border-line py-5 first:pt-0"
                  >
                    <div className="flex flex-col items-center gap-2.5">
                      <span className="text-xs font-bold text-amber-ink tabular-nums" aria-hidden="true">
                        {toFa(i + 2).padStart(2, "۰")}
                      </span>
                      <Link
                        href={`/news/${n.slug}`}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="block shrink-0 overflow-hidden rounded-xl border border-line/70 bg-sunken"
                      >
                        <NewsImage
                          src={n.image}
                          className="size-20 transition-transform duration-500 group-hover:scale-[1.04] sm:size-24"
                        />
                      </Link>
                    </div>
                    <div className="min-w-0 space-y-1.5 py-0.5">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-soft">
                        <Badge tone="teal">{n.category.name}</Badge>
                        {n.publishedAt && (
                          <time dateTime={n.publishedAt.toISOString()}>{formatJalaliDate(n.publishedAt)}</time>
                        )}
                      </div>
                      <h3 className="line-clamp-2 text-base font-extrabold leading-7">
                        <Link href={`/news/${n.slug}`} className="transition-colors hover:text-teal">
                          {n.title}
                        </Link>
                      </h3>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <div className="pt-6">
              <ButtonLink href="/news" variant="secondary" className="self-start">
                همه اخبار و اطلاعیه‌ها
                <ArrowLeft className="size-4" aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
