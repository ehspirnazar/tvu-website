import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { Badge, Breadcrumb } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { NewsContent } from "@/components/news/news-content";
import { NewsImage } from "@/components/news/news-image";
import { getPublicEventBySlug } from "@/services/public-events.service";
import { getPublicSiteSettings } from "@/services/public-settings.service";
import { formatJalaliDate } from "@/lib/utils/persian";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);
  if (!event) return { title: "رویداد پیدا نشد", robots: { index: false } };
  const settings = await getPublicSiteSettings();
  const image = event.image ?? settings.defaultNewsImageUrl;
  return {
    title: event.title,
    description: event.summary,
    alternates: { canonical: `/events/${event.slug}` },
    openGraph: {
      type: "article",
      url: `/events/${event.slug}`,
      title: event.title,
      description: event.summary,
      images: image
        ? [{ url: image, alt: event.title }]
        : [{ url: "/images/og-cover.png", width: 1200, height: 630, alt: settings.siteName }],
    },
  };
}

export default async function EventDetailPage({ params }: Props) {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);
  if (!event) notFound();
  const settings = await getPublicSiteSettings();
  const heroImage = event.image ?? settings.defaultNewsImageUrl;

  return (
    <article className="container-page pb-16 pt-8 sm:pb-20 sm:pt-12">
      <Breadcrumb
        items={[
          { label: "خانه", href: "/" },
          { label: "رویدادها", href: "/events" },
          { label: event.title },
        ]}
      />

      <header className="mx-auto mt-10 max-w-3xl space-y-5 text-center sm:mt-12">
        <div className="flex justify-center">
          <Badge tone="teal">رویداد دانشگاه</Badge>
        </div>
        <h1 className="type-h1 text-balance">{event.title}</h1>
        <p className="type-lead">{event.summary}</p>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-1 text-sm text-soft">
          <span className="inline-flex items-center gap-2">
            <CalendarDays className="size-4 text-amber" aria-hidden="true" />
            <time dateTime={event.startAt.toISOString()}>{formatJalaliDate(event.startAt, true)}</time>
            {event.endAt && <span>تا {formatJalaliDate(event.endAt, true)}</span>}
          </span>
          {event.location && (
            <span className="inline-flex items-center gap-2">
              <MapPin className="size-4 text-amber" aria-hidden="true" />
              {event.location}
            </span>
          )}
        </div>
      </header>

      <div className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-2xl border border-line bg-sunken shadow-card sm:mt-12">
        <NewsImage src={heroImage} alt={event.title} priority className="aspect-[16/9] w-full" />
      </div>

      <div className="mx-auto mt-10 max-w-3xl sm:mt-12">
        <NewsContent content={event.content} contentFormat={event.contentFormat} />
        <div className="mt-12">
          <ButtonLink href="/events" variant="secondary">
            <ArrowRight className="size-4" aria-hidden="true" />
            بازگشت به فهرست رویدادها
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
