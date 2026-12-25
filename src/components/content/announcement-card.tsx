import Link from "next/link";
import { ArrowLeft, Pin } from "lucide-react";
import type { AnnouncementListItem } from "@/services/public-announcements.service";
import { ANNOUNCEMENT_PRIORITY_META } from "@/lib/content/announcements";
import { formatJalaliDate } from "@/lib/utils/persian";
import { Badge } from "@/components/ui/misc";
import { NewsImage } from "@/components/news/news-image";

export function AnnouncementCard({ item }: { item: AnnouncementListItem }) {
  const priority = ANNOUNCEMENT_PRIORITY_META[item.priority];
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift">
      <Link
        href={`/announcements/${item.slug}`}
        className="relative block aspect-[16/8] overflow-hidden bg-sunken"
        tabIndex={-1}
        aria-hidden="true"
      >
        <NewsImage
          src={item.image}
          className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {item.isPinned && (
          <span className="absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-1 text-xs font-bold text-amber-contrast shadow-sm">
            <Pin className="size-3.5" aria-hidden="true" />
            سنجاق‌شده
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-soft">
          {item.priority !== "normal" ? (
            <Badge tone={priority.tone}>{priority.label}</Badge>
          ) : (
            <Badge tone="teal">اطلاعیه</Badge>
          )}
          {item.publishedAt && (
            <time dateTime={item.publishedAt.toISOString()}>{formatJalaliDate(item.publishedAt)}</time>
          )}
        </div>
        <h2 className="mt-3.5 text-lg font-extrabold leading-8">
          <Link href={`/announcements/${item.slug}`} className="transition-colors group-hover:text-teal">
            {item.title}
          </Link>
        </h2>
        <p className="mt-2.5 line-clamp-3 text-sm leading-7 text-soft">{item.summary}</p>
        {item.expiresAt && (
          <p className="mt-3 text-xs text-soft">معتبر تا {formatJalaliDate(item.expiresAt)}</p>
        )}
        <div className="mt-auto pt-5">
          <Link
            href={`/announcements/${item.slug}`}
            className="inline-flex items-center gap-2.5 text-sm font-bold text-teal"
          >
            مشاهده اطلاعیه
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
