import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarClock, CalendarDays, Pin } from "lucide-react";
import { Badge, Breadcrumb } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { NewsContent } from "@/components/news/news-content";
import { NewsImage } from "@/components/news/news-image";
import { getPublicAnnouncementBySlug } from "@/services/public-announcements.service";
import { getPublicSiteSettings } from "@/services/public-settings.service";
import { ANNOUNCEMENT_PRIORITY_META } from "@/lib/content/announcements";
import { formatJalaliDate } from "@/lib/utils/persian";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const announcement = await getPublicAnnouncementBySlug(slug);
  if (!announcement) return { title: "اطلاعیه پیدا نشد", robots: { index: false } };
  const settings = await getPublicSiteSettings();
  const image = announcement.image ?? settings.defaultNewsImageUrl;
  return {
    title: announcement.title,
    description: announcement.summary,
    alternates: { canonical: `/announcements/${announcement.slug}` },
    openGraph: {
      type: "article",
      url: `/announcements/${announcement.slug}`,
      title: announcement.title,
      description: announcement.summary,
      publishedTime: announcement.publishedAt?.toISOString(),
      images: image
        ? [{ url: image, alt: announcement.title }]
        : [{ url: "/images/og-cover.png", width: 1200, height: 630, alt: settings.siteName }],
    },
  };
}

export default async function AnnouncementDetailPage({ params }: Props) {
  const { slug } = await params;
  const announcement = await getPublicAnnouncementBySlug(slug);
  if (!announcement) notFound();
  const settings = await getPublicSiteSettings();
  const heroImage = announcement.image ?? settings.defaultNewsImageUrl;
  const priority = ANNOUNCEMENT_PRIORITY_META[announcement.priority];

  return (
    <article className="container-page pb-16 pt-8 sm:pb-20 sm:pt-12">
      <Breadcrumb
        items={[
          { label: "خانه", href: "/" },
          { label: "اطلاعیه‌ها", href: "/announcements" },
          { label: announcement.title },
        ]}
      />

      <header className="mx-auto mt-10 max-w-3xl space-y-5 text-center sm:mt-12">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {announcement.isPinned && (
            <Badge tone="amber">
              <Pin className="me-1 size-3.5" aria-hidden="true" />
              سنجاق‌شده
            </Badge>
          )}
          <Badge tone={priority.tone}>{priority.label === "عادی" ? "اطلاعیه" : priority.label}</Badge>
        </div>
        <h1 className="type-h1 text-balance">{announcement.title}</h1>
        <p className="type-lead">{announcement.summary}</p>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-1 text-sm text-soft">
          {announcement.publishedAt && (
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="size-4 text-amber" aria-hidden="true" />
              <time dateTime={announcement.publishedAt.toISOString()}>
                {formatJalaliDate(announcement.publishedAt)}
              </time>
            </span>
          )}
          {announcement.expiresAt && (
            <span className="inline-flex items-center gap-2">
              <CalendarClock className="size-4 text-amber" aria-hidden="true" />
              معتبر تا {formatJalaliDate(announcement.expiresAt)}
            </span>
          )}
        </div>
      </header>

      <div className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-2xl border border-line bg-sunken shadow-card sm:mt-12">
        <NewsImage src={heroImage} alt={announcement.title} priority className="aspect-[16/9] w-full" />
      </div>

      <div className="mx-auto mt-10 max-w-3xl sm:mt-12">
        <NewsContent content={announcement.content} contentFormat={announcement.contentFormat} />
        <div className="mt-12">
          <ButtonLink href="/announcements" variant="secondary">
            <ArrowRight className="size-4" aria-hidden="true" />
            بازگشت به فهرست اطلاعیه‌ها
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
