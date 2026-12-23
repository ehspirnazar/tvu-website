import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CalendarDays, UserRound } from "lucide-react";
import { Badge, Breadcrumb } from "@/components/ui/misc";
import { NewsContent } from "@/components/news/news-content";
import { NewsImage } from "@/components/news/news-image";
import { NewsCard } from "@/components/news/news-card";
import { getPublishedNewsBySlug, getRelatedNews } from "@/services/news.service";
import { formatJalaliDate } from "@/lib/utils/persian";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const news = await getPublishedNewsBySlug(slug);
  if (!news) return { title: "خبر پیدا نشد", robots: { index: false } };
  return {
    title: news.title,
    description: news.excerpt,
    alternates: { canonical: `/news/${news.slug}` },
    openGraph: {
      type: "article",
      title: news.title,
      description: news.excerpt,
      publishedTime: news.publishedAt?.toISOString(),
      images: news.image ? [{ url: news.image }] : undefined,
    },
  };
}

export default async function NewsDetailPage({ params }: Props) {
  const { slug } = await params;
  const news = await getPublishedNewsBySlug(slug);
  if (!news) notFound();
  const related = await getRelatedNews(news.id, news.categoryId, 3);

  return (
    <article className="container-page py-10 sm:py-14">
      <Breadcrumb
        items={[
          { label: "خانه", href: "/" },
          { label: "اخبار و اطلاعیه‌ها", href: "/news" },
          { label: news.category.name, href: `/news?category=${news.category.slug}` },
          { label: news.title },
        ]}
      />

      <header className="mx-auto mt-8 max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          {news.isFeatured && <Badge tone="amber">خبر ویژه</Badge>}
          <Badge tone="teal">{news.category.name}</Badge>
        </div>
        <h1 className="text-3xl font-black leading-[1.6] sm:text-4xl">{news.title}</h1>
        <p className="text-lg leading-9 text-soft">{news.excerpt}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-line py-3 text-sm text-soft">
          {news.publishedAt && (
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="size-4" aria-hidden="true" />
              <time dateTime={news.publishedAt.toISOString()}>{formatJalaliDate(news.publishedAt)}</time>
            </span>
          )}
          <span className="inline-flex items-center gap-2">
            <UserRound className="size-4" aria-hidden="true" />
            منتشرکننده: {news.publisher}
          </span>
        </div>
      </header>

      <div className="mx-auto mt-8 max-w-4xl overflow-hidden rounded-[var(--radius-card)] border border-line">
        <NewsImage src={news.image} alt={news.title} priority className="aspect-[16/9] w-full" />
      </div>

      <div className="mx-auto mt-10 max-w-3xl">
        <NewsContent content={news.content} />
        <Link href="/news" className="mt-12 inline-flex items-center gap-2 font-bold text-teal hover:underline">
          <ArrowRight className="size-4" aria-hidden="true" />
          بازگشت به فهرست اخبار
        </Link>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related" className="mt-20 border-t border-line pt-12">
          <h2 id="related" className="mb-8 text-2xl font-black">اخبار مرتبط</h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((n) => (
              <li key={n.id}><NewsCard item={n} /></li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
