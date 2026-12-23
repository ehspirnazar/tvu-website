import Link from "next/link";
import { ArrowLeft, Megaphone } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import type { NewsListItem } from "@/services/news.service";
import { formatJalaliDate } from "@/lib/utils/persian";

function BlueprintArt() {
  // نقشه‌ی فنی چرخ‌دنده با اندازه‌گذاری؛ ظاهر اصلی هویت بصری.
  const teeth = 14;
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2;
    const a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2 - 0.002;
    const r = i % 2 === 0 ? 150 : 124;
    pts.push(`${(200 + Math.cos(a0) * r).toFixed(1)},${(200 + Math.sin(a0) * r).toFixed(1)}`, `${(200 + Math.cos(a1) * r).toFixed(1)},${(200 + Math.sin(a1) * r).toFixed(1)}`);
  }
  return (
    <svg viewBox="0 0 400 400" className="h-auto w-full text-ink" role="img" aria-label="طرح نقشه فنی یک چرخ‌دنده با خط‌های اندازه‌گذاری">
      <g fill="none" stroke="currentColor" strokeWidth="1.2" opacity=".5">
        <circle cx="200" cy="200" r="190" strokeDasharray="2 6" />
        <line x1="200" y1="6" x2="200" y2="394" strokeDasharray="10 4 2 4" />
        <line x1="6" y1="200" x2="394" y2="200" strokeDasharray="10 4 2 4" />
      </g>
      <polygon points={pts.join(" ")} fill="var(--teal-soft)" stroke="var(--brand)" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="200" cy="200" r="78" fill="var(--paper)" stroke="var(--brand)" strokeWidth="3" />
      <circle cx="200" cy="200" r="30" fill="var(--amber)" stroke="var(--brand)" strokeWidth="3" />
      <g stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round">
        <path d="M200 140v-0M200 170v-8" opacity="0" />
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <line key={deg} x1="200" y1="232" x2="200" y2="262" transform={`rotate(${deg} 200 200)`} />
        ))}
      </g>
      <g stroke="currentColor" strokeWidth="1.4" fill="none">
        <line x1="50" y1="368" x2="350" y2="368" />
        <line x1="50" y1="358" x2="50" y2="378" />
        <line x1="350" y1="358" x2="350" y2="378" />
        <line x1="375" y1="50" x2="375" y2="350" />
        <line x1="365" y1="50" x2="385" y2="50" />
        <line x1="365" y1="350" x2="385" y2="350" />
      </g>
      <g fill="var(--paper)" stroke="none">
        <rect x="170" y="358" width="60" height="20" />
        <rect x="365" y="190" width="20" height="20" />
      </g>
      <g fill="currentColor" fontSize="12" fontWeight="600" textAnchor="middle">
        <text x="200" y="373">Ø ۳۰۰</text>
        <text x="375" y="204" transform="rotate(90 375 200)">۳۰۰</text>
      </g>
    </svg>
  );
}

export function Hero({ featured }: { featured: NewsListItem | null }) {
  return (
    <section aria-labelledby="hero-title" className="bg-blueprint relative overflow-hidden border-b border-line">
      <div className="container-page grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-12 lg:py-24">
        <div className="space-y-7 lg:col-span-7">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-semibold text-soft">
            <span className="size-2 rounded-full bg-amber" aria-hidden="true" />
            دانشگاه ملی مهارت
          </p>
          <h1 id="hero-title" className="text-4xl font-black leading-[1.35] tracking-tight sm:text-5xl lg:text-[3.4rem]">
            مهارت‌آموزی دانشگاهی،
            <br />
            از کارگاه تا بازار کار
          </h1>
          <p className="max-w-xl text-lg leading-9 text-soft">
            آموزش‌های فنی، حرفه‌ای و مهارتی با تمرین عملی در کارگاه‌ها و آموزشکده‌های سراسر کشور؛ از دانستن تا ساختن.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/news" size="lg">
              اخبار و اطلاعیه‌ها
              <ArrowLeft className="size-5" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/#services" variant="secondary" size="lg">
              ورود به سامانه‌ها
            </ButtonLink>
            <ButtonLink href="/#fields" variant="ghost" size="lg">
              حوزه‌های آموزشی
            </ButtonLink>
          </div>
        </div>

        <div className="relative lg:col-span-5">
          <div className="mx-auto max-w-sm lg:max-w-none">
            <BlueprintArt />
          </div>
          {featured ? (
            <Link
              href={`/news/${featured.slug}`}
              className="group -mt-8 block rounded-[var(--radius-card)] border border-line border-s-4 border-s-amber bg-surface p-5 shadow-lg transition-colors hover:border-ink/30 hover:border-s-amber sm:-mt-12 lg:absolute lg:inset-x-0 lg:bottom-0 lg:mt-0 lg:translate-y-6"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-teal">
                <Megaphone className="size-4" aria-hidden="true" />
                {featured.isFeatured ? "خبر ویژه" : "تازه‌ترین خبر"}
                {featured.publishedAt && <span className="font-medium text-soft">— {formatJalaliDate(featured.publishedAt)}</span>}
              </span>
              <span className="mt-2 block text-base font-extrabold leading-8 group-hover:text-teal">{featured.title}</span>
            </Link>
          ) : (
            <p className="mt-6 rounded-[var(--radius-card)] border border-dashed border-line bg-surface p-5 text-sm text-soft">
              هنوز خبر منتشرشده‌ای وجود ندارد. از پنل مدیریت یک خبر منتشر کنید.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
