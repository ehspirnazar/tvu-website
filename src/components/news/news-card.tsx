import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { NewsListItem } from "@/services/news.service";
import { formatJalaliDate } from "@/lib/utils/persian";
import { Badge } from "@/components/ui/misc";
import { NewsImage } from "./news-image";

export function NewsCard({ item }: { item: NewsListItem }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
      <Link href={`/news/${item.slug}`} className="block overflow-hidden" tabIndex={-1} aria-hidden="true">
        <NewsImage src={item.image} className="aspect-[16/10] w-full transition-transform duration-300 group-hover:scale-[1.03]" />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-soft">
          <Badge tone="teal">{item.category.name}</Badge>
          {item.publishedAt && <time dateTime={item.publishedAt.toISOString()}>{formatJalaliDate(item.publishedAt)}</time>}
        </div>
        <h3 className="text-lg font-extrabold leading-8">
          <Link href={`/news/${item.slug}`} className="hover:text-teal">{item.title}</Link>
        </h3>
        <p className="line-clamp-3 text-sm leading-7 text-soft">{item.excerpt}</p>
        <Link href={`/news/${item.slug}`} className="mt-auto inline-flex items-center gap-1.5 text-sm font-bold text-teal">
          مشاهده جزئیات
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
