import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { NAV_LINKS, SERVICES, SITE } from "@/content/site";
import { jalaliYear } from "@/lib/utils/persian";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-sunken/60">
      <div className="container-page grid gap-10 py-14 md:grid-cols-12">
        <div className="space-y-4 md:col-span-5">
          <Logo />
          <p className="max-w-md text-sm leading-8 text-soft">
            دانشگاه ملی مهارت، آموزش‌های فنی، حرفه‌ای و مهارتی را با رویکرد کارگاهی و پیوند با بازار کار ارائه می‌کند.
            این وب‌سایت یک بازطراحی دانشگاهی و غیررسمی است و جایگزین پایگاه رسمی دانشگاه نیست.
          </p>
          <a
            href={SITE.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-teal hover:underline"
          >
            رفتن به وب‌سایت رسمی
            <ArrowUpLeft className="size-4" aria-hidden="true" />
          </a>
        </div>

        <nav aria-label="پیوندهای مهم" className="md:col-span-3">
          <h2 className="mb-4 text-sm font-extrabold">پیوندهای مهم</h2>
          <ul className="space-y-2.5 text-sm">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-soft hover:text-ink hover:underline">{l.label}</Link>
              </li>
            ))}
            <li>
              <Link href="/admin/login" className="text-soft hover:text-ink hover:underline">ورود مدیران سایت</Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="خدمات" className="md:col-span-4">
          <h2 className="mb-4 text-sm font-extrabold">دسترسی به خدمات</h2>
          <ul className="space-y-2.5 text-sm">
            {SERVICES.map((s) => (
              <li key={s.id}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="flex items-baseline justify-between gap-3 text-soft hover:text-ink">
                  <span className="hover:underline">{s.title}</span>
                  <span className="ltr shrink-0 text-xs opacity-70">{s.host}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-1 py-5 text-xs text-soft sm:flex-row sm:items-center sm:justify-between">
          <p>© {jalaliYear()} — پروژه بازطراحی وب‌سایت دانشگاه ملی مهارت (نمایشی و آموزشی)</p>
          <p>نام و مالکیت معنوی دانشگاه ملی مهارت متعلق به خود دانشگاه است.</p>
        </div>
      </div>
    </footer>
  );
}
