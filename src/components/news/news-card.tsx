import Link from "next/link";
import { ArrowLeft, Star } from "lucide-react";
import type { NewsListItem } from "@/services/news.service";
import { formatJalaliDate } from "@/lib/utils/persian";
import { Badge } from "@/components/ui/misc";
import { NewsImage } from "./news-image";

export function NewsCard({ item }: { item: NewsListItem }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift">
      <Link
        href={`/news/${item.slug}`}
        className="relative block aspect-[16/10] overflow-hidden bg-sunken"
        tabIndex={-1}
        aria-hidden="true"
      >
        <NewsImage
          src={item.image}
          className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {item.isFeatured && (
          <span className="absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-1 text-xs font-bold text-amber-contrast shadow-sm">
            <Star className="size-3.5 fill-current" aria-hidden="true" />
            خبر ویژه
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-soft">
          <Badge tone="teal">{item.category.name}</Badge>
          {item.publishedAt && (
            <time dateTime={item.publishedAt.toISOString()}>{formatJalaliDate(item.publishedAt)}</time>
          )}
        </div>
        <h3 className="mt-3.5 text-lg font-extrabold leading-8">
          <Link href={`/news/${item.slug}`} className="transition-colors group-hover:text-teal">
            {item.title}
          </Link>
        </h3>
        <p className="mt-2.5 line-clamp-3 text-sm leading-7 text-soft">{item.excerpt}</p>
        <div className="mt-auto pt-5">
          <Link
            href={`/news/${item.slug}`}
            className="inline-flex items-center gap-2.5 text-sm font-bold text-teal"
          >
            مشاهده جزئیات
            <span
              className="inline-flex size-7 items-center justify-center rounded-full border border-teal/25 bg-teal-soft transition-colors duration-200 group-hover:border-teal group-hover:bg-teal group-hover:text-brand-fg"
              aria-hidden="true"
            >
              <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
