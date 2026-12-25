import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarDays, UserRound } from "lucide-react";
import { Badge, Breadcrumb } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { NewsContent } from "@/components/news/news-content";
import { NewsImage } from "@/components/news/news-image";
import { NewsCard } from "@/components/news/news-card";
import { getPublishedNewsBySlug, getRelatedNews } from "@/services/news.service";
import { getPublicSiteSettings } from "@/services/public-settings.service";
import { formatJalaliDate } from "@/lib/utils/persian";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const news = await getPublishedNewsBySlug(slug);
  if (!news) return { title: "خبر پیدا نشد", robots: { index: false } };
  const settings = await getPublicSiteSettings();
  const image = news.image ?? settings.defaultNewsImageUrl;
  return {
    title: news.title,
    description: news.excerpt,
    alternates: { canonical: `/news/${news.slug}` },
    openGraph: {
      type: "article",
      url: `/news/${news.slug}`,
      title: news.title,
      description: news.excerpt,
      publishedTime: news.publishedAt?.toISOString(),
      images: image
        ? [{ url: image, alt: news.title }]
        : [{ url: "/images/og-cover.png", width: 1200, height: 630, alt: settings.siteName }],
    },
  };
}

export default async function NewsDetailPage({ params }: Props) {
  const { slug } = await params;
  const news = await getPublishedNewsBySlug(slug);
  if (!news) notFound();
  const [related, settings] = await Promise.all([
    getRelatedNews(news.id, news.categoryId, 3),
    getPublicSiteSettings(),
  ]);
  const heroImage = news.image ?? settings.defaultNewsImageUrl;
  const relatedItems = related.map((n) => ({ ...n, image: n.image ?? settings.defaultNewsImageUrl }));

  return (
    <article className="container-page pb-16 pt-8 sm:pb-20 sm:pt-12">
      <Breadcrumb
        items={[
          { label: "خانه", href: "/" },
          { label: "اخبار و اطلاعیه‌ها", href: "/news" },
          {
            label: news.category?.name ?? "دسته‌بندی",
            href: `/news?category=${news.category?.slug ?? ""}`,
          },
          { label: news.title },
        ]}
      />

      <header className="mx-auto mt-10 max-w-3xl space-y-5 text-center sm:mt-12">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {news.isFeatured && <Badge tone="amber">خبر ویژه</Badge>}
          <Badge tone="teal">{news.category?.name ?? "دسته‌بندی"}</Badge>
        </div>
        <h1 className="type-h1 text-balance">{news.title}</h1>
        <p className="type-lead">{news.excerpt}</p>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-1 text-sm text-soft">
          {news.publishedAt && (
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="size-4 text-amber" aria-hidden="true" />
              <time dateTime={news.publishedAt.toISOString()}>{formatJalaliDate(news.publishedAt)}</time>
            </span>
          )}
          <span className="inline-flex items-center gap-2">
            <UserRound className="size-4 text-amber" aria-hidden="true" />
            منتشرکننده: {news.publisher}
          </span>
        </div>
      </header>

      <div className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-2xl border border-line bg-sunken shadow-card sm:mt-12">
        <NewsImage src={heroImage} alt={news.title} priority className="aspect-[16/9] w-full" />
      </div>

      <div className="mx-auto mt-10 max-w-3xl sm:mt-12">
        <NewsContent content={news.content} contentFormat={news.contentFormat} />
        <div className="mt-12">
          <ButtonLink href="/news" variant="secondary">
            <ArrowRight className="size-4" aria-hidden="true" />
            بازگشت به فهرست اخبار
          </ButtonLink>
        </div>
      </div>

      {relatedItems.length > 0 && (
        <section aria-labelledby="related" className="mt-20 border-t border-line pt-12">
          <p className="type-eyebrow mb-3">بیشتر بخوانید</p>
          <h2 id="related" className="type-h2 mb-8">
            اخبار مرتبط
          </h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedItems.map((n) => (
              <li key={n.id}>
                <NewsCard item={n} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
