import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { NewsListItem } from "@/services/news.service";
import { EmptyState, Badge } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { formatJalaliDate, toFa } from "@/lib/utils/persian";
import { NewsImage } from "@/components/news/news-image";
import { SectionHeading } from "./section-heading";

export function NewsSection({ items }: { items: NewsListItem[] }) {
  const [lead, ...rest] = items;
  return (
    <section id="news" aria-labelledby="news-title" className="container-page pt-24">
      <SectionHeading
        id="news-title"
        title="اخبار و اطلاعیه‌ها"
        note="آخرین رویدادها، اطلاعیه‌های آموزشی و فراخوان‌های دانشگاه؛ مستقیم از پایگاه داده."
        dimension={items.length ? `${toFa(items.length)} مورد اخیر` : undefined}
      />
      {!lead ? (
        <EmptyState
          title="هنوز خبری منتشر نشده است"
          description="پس از انتشار اولین خبر از پنل مدیریت، اینجا نمایش داده می‌شود."
          action={<ButtonLink href="/admin/login" variant="secondary">ورود به پنل مدیریت</ButtonLink>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <article className="group overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface lg:col-span-7">
            <Link href={`/news/${lead.slug}`} className="block overflow-hidden" tabIndex={-1} aria-hidden="true">
              <NewsImage src={lead.image} className="aspect-[16/9] w-full transition-transform duration-300 group-hover:scale-[1.02]" />
            </Link>
            <div className="space-y-3 p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-3 text-sm text-soft">
                {lead.isFeatured && <Badge tone="amber">خبر ویژه</Badge>}
                <Badge tone="teal">{lead.category.name}</Badge>
                {lead.publishedAt && <time dateTime={lead.publishedAt.toISOString()}>{formatJalaliDate(lead.publishedAt)}</time>}
              </div>
              <h3 className="text-2xl font-black leading-[1.7] sm:text-3xl">
                <Link href={`/news/${lead.slug}`} className="hover:text-teal">{lead.title}</Link>
              </h3>
              <p className="leading-8 text-soft">{lead.excerpt}</p>
              <Link href={`/news/${lead.slug}`} className="inline-flex items-center gap-1.5 font-bold text-teal">
                مشاهده جزئیات
                <ArrowLeft className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          <div className="flex flex-col gap-4 lg:col-span-5">
            {rest.map((n) => (
              <article key={n.id} className="group flex gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-3 transition-colors hover:border-ink/30">
                <Link href={`/news/${n.slug}`} tabIndex={-1} aria-hidden="true" className="shrink-0 overflow-hidden rounded-lg">
                  <NewsImage src={n.image} className="size-24 sm:size-28" />
                </Link>
                <div className="min-w-0 space-y-1.5 py-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-soft">
                    <Badge tone="teal">{n.category.name}</Badge>
                    {n.publishedAt && <time dateTime={n.publishedAt.toISOString()}>{formatJalaliDate(n.publishedAt)}</time>}
                  </div>
                  <h3 className="line-clamp-2 text-base font-extrabold leading-7">
                    <Link href={`/news/${n.slug}`} className="hover:text-teal">{n.title}</Link>
                  </h3>
                </div>
              </article>
            ))}
            <ButtonLink href="/news" variant="secondary" className="mt-auto self-start">
              همه اخبار و اطلاعیه‌ها
              <ArrowLeft className="size-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        </div>
      )}
    </section>
  );
}
