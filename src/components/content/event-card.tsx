import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import type { EventListItem } from "@/services/public-events.service";
import { formatJalaliDate } from "@/lib/utils/persian";
import { Badge } from "@/components/ui/misc";
import { NewsImage } from "@/components/news/news-image";

export function EventCard({ item }: { item: EventListItem }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift">
      <Link
        href={`/events/${item.slug}`}
        className="relative block aspect-[16/8] overflow-hidden bg-sunken"
        tabIndex={-1}
        aria-hidden="true"
      >
        <NewsImage
          src={item.image}
          className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span className="absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-console/90 px-3 py-1 text-xs font-bold text-console-fg shadow-sm">
          <CalendarDays className="size-3.5 text-console-gold" aria-hidden="true" />
          <time dateTime={item.startAt.toISOString()}>{formatJalaliDate(item.startAt, true)}</time>
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="teal">رویداد</Badge>
          {item.location && (
            <span className="inline-flex items-center gap-1.5 text-xs text-soft">
              <MapPin className="size-3.5 text-amber" aria-hidden="true" />
              {item.location}
            </span>
          )}
        </div>
        <h2 className="mt-3.5 text-lg font-extrabold leading-8">
          <Link href={`/events/${item.slug}`} className="transition-colors group-hover:text-teal">
            {item.title}
          </Link>
        </h2>
        <p className="mt-2.5 line-clamp-3 text-sm leading-7 text-soft">{item.summary}</p>
        {item.endAt && (
          <p className="mt-3 text-xs text-soft">پایان: {formatJalaliDate(item.endAt, true)}</p>
        )}
        <div className="mt-auto pt-5">
          <Link
            href={`/events/${item.slug}`}
            className="inline-flex items-center gap-2.5 text-sm font-bold text-teal"
          >
            مشاهده رویداد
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
