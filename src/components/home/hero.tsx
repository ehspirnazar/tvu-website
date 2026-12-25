import Link from "next/link";
import { ArrowLeft, Megaphone } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import type { NewsListItem } from "@/services/news.service";
import { SITE } from "@/content/site";
import { formatJalaliDate } from "@/lib/utils/persian";

/** ترکیب خطی طاق، خورشید و کتاب گشوده؛ نشانه‌ی هویت دانشگاهی و مهارتی. */
function AcademicArt() {
  const rays = Array.from({ length: 12 }, (_, i) => (i * 30 * Math.PI) / 180);
  return (
    <svg
      viewBox="0 0 420 360"
      className="h-auto w-full"
      role="img"
      aria-label="طرح نمادین طاق دانشگاه، خورشید و کتاب گشوده"
    >
      <defs>
        <linearGradient id="hero-arch-gradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--teal-soft)" stopOpacity="0.92" />
          <stop offset="1" stopColor="var(--surface)" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      <path
        d="M56 326V168C56 80 124 18 210 18s154 62 154 150v158"
        fill="none"
        stroke="var(--brand)"
        strokeOpacity=".32"
        strokeWidth="1.2"
      />
      <path
        d="M78 326V170c0-78 58-134 132-134s132 56 132 134v156Z"
        fill="url(#hero-arch-gradient)"
        stroke="var(--brand)"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M98 326V174c0-64 48-112 112-112s112 48 112 112v152"
        fill="none"
        stroke="var(--line-strong)"
        strokeWidth="1.2"
      />

      <circle cx="210" cy="168" r="66" fill="var(--amber)" opacity=".14" />
      <g stroke="var(--amber)" strokeWidth="2" strokeLinecap="round" opacity=".85">
        {rays.map((a, i) => (
          <line
            key={i}
            x1={210 + Math.cos(a) * 58}
            y1={168 + Math.sin(a) * 58}
            x2={210 + Math.cos(a) * 69}
            y2={168 + Math.sin(a) * 69}
          />
        ))}
      </g>
      <circle cx="210" cy="168" r="44" fill="var(--amber)" />
      <path
        d="M186 151a32 32 0 0 1 27-12"
        fill="none"
        stroke="var(--paper)"
        strokeOpacity=".45"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      <line x1="40" y1="326" x2="380" y2="326" stroke="var(--brand)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="40" cy="326" r="3.5" fill="var(--brand)" />
      <circle cx="380" cy="326" r="3.5" fill="var(--brand)" />

      <path
        d="M210 320c-30-18-68-20-98-11v-33c30-9 68-7 98 11Z"
        fill="var(--surface)"
        stroke="var(--brand)"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M210 320c30-18 68-20 98-11v-33c-30-9-68-7-98 11Z"
        fill="var(--surface)"
        stroke="var(--brand)"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <g fill="none" stroke="var(--line-strong)" strokeWidth="1.4" strokeLinecap="round">
        <path d="M130 288c22-4 42-1 60 8" />
        <path d="M130 298c22-4 42-1 60 8" />
        <path d="M290 288c-22-4-42-1-60 8" />
        <path d="M290 298c-22-4-42-1-60 8" />
      </g>
      <path d="M210 287v33" stroke="var(--brand)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Hero({
  featured,
  siteName = SITE.name,
  heroImageUrl = null,
  sectionImageUrl = null,
}: {
  featured: NewsListItem | null;
  siteName?: string;
  heroImageUrl?: string | null;
  sectionImageUrl?: string | null;
}) {
  return (
    <section aria-labelledby="hero-title" className="bg-hero-wash relative overflow-hidden border-b border-line">
      {sectionImageUrl && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true" data-testid="section-image-hero">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sectionImageUrl} alt="" className="size-full object-cover opacity-20" />
          <div className="absolute inset-0 bg-paper/75" />
        </div>
      )}
      <div className="container-page relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
        <div className="space-y-7 lg:col-span-7">
          <p className="inline-flex items-center gap-2.5 rounded-full border border-line bg-surface/85 px-3.5 py-1.5 text-xs font-bold text-soft backdrop-blur">
            <span className="size-1.5 rounded-full bg-amber" aria-hidden="true" />
            {siteName} · پایگاه اطلاع‌رسانی
          </p>
          <h1 id="hero-title" className="type-display text-ink">
            مهارت‌آموزی دانشگاهی،
            <span className="mt-1 block text-brand">از کارگاه تا بازار کار</span>
          </h1>
          <p className="type-lead max-w-xl">
            آموزش‌های فنی، حرفه‌ای و مهارتی با تمرین عملی در کارگاه‌ها و آموزشکده‌های سراسر کشور؛ از دانستن تا ساختن.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <ButtonLink href="/news" size="lg">
              اخبار و اطلاعیه‌ها
              <ArrowLeft className="size-5" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/#services" variant="secondary" size="lg">
              ورود به سامانه‌ها
            </ButtonLink>
          </div>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm font-semibold text-soft">
            <li className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-teal" aria-hidden="true" />
              آموزش عملی در کارگاه‌ها
            </li>
            <li className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-teal" aria-hidden="true" />
              پیوند با بازار کار
            </li>
          </ul>
        </div>

        <div className="lg:col-span-5">
          <div className="mx-auto w-full max-w-lg overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
            <div className="bg-hero-wash flex items-center justify-center px-6 pb-2 pt-4 sm:px-10">
              {heroImageUrl ? (
                <div data-testid="hero-image" className="w-full overflow-hidden rounded-2xl border border-line/70 bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={heroImageUrl} alt="" className="aspect-[4/3] w-full object-cover" />
                </div>
              ) : (
                <div className="w-full max-w-[21rem]">
                  <AcademicArt />
                </div>
              )}
            </div>
            {featured ? (
              <Link
                href={`/news/${featured.slug}`}
                className="group block border-t border-line bg-surface p-5 transition-colors hover:bg-paper/60 sm:p-6"
              >
                <span className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-bold text-teal">
                    <Megaphone className="size-4" aria-hidden="true" />
                    {featured.isFeatured ? "خبر ویژه" : "تازه‌ترین خبر"}
                  </span>
                  {featured.publishedAt && (
                    <time dateTime={featured.publishedAt.toISOString()} className="text-soft">
                      {formatJalaliDate(featured.publishedAt)}
                    </time>
                  )}
                </span>
                <span className="mt-2.5 block text-lg font-extrabold leading-8 text-ink transition-colors group-hover:text-teal">
                  {featured.title}
                </span>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-soft">
                  خواندن خبر
                  <ArrowLeft
                    className="size-3.5 transition-transform group-hover:-translate-x-1 group-hover:text-teal"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ) : (
              <p className="border-t border-line p-5 text-sm leading-7 text-soft sm:p-6">
                هنوز خبر منتشرشده‌ای وجود ندارد. از پنل مدیریت یک خبر منتشر کنید.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
