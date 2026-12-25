import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { NAV_LINKS, SITE } from "@/content/site";
import { staticPublicServices, type PublicServiceLink } from "@/lib/content/public-types";
import { jalaliYear } from "@/lib/utils/persian";
import { Logo } from "./logo";

export function SiteFooter({
  services = staticPublicServices(),
  siteName = SITE.name,
  logoUrl = null,
}: {
  services?: PublicServiceLink[];
  siteName?: string;
  logoUrl?: string | null;
}) {
  const name = siteName.trim() || SITE.name;
  return (
    <footer className="mt-28 border-t border-line bg-surface">
      <div className="container-page grid gap-12 py-16 md:grid-cols-12">
        <div className="space-y-5 md:col-span-5">
          <Logo siteName={name} logoUrl={logoUrl} />
          <p className="max-w-md text-sm leading-8 text-soft">
            {name}، آموزش‌های فنی، حرفه‌ای و مهارتی را با رویکرد کارگاهی و پیوند با بازار کار ارائه می‌کند.
            این وب‌سایت یک بازطراحی دانشگاهی و غیررسمی است و جایگزین پایگاه رسمی دانشگاه نیست.
          </p>
          <a
            href={SITE.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2 text-sm font-bold text-ink transition-colors hover:border-line-strong hover:bg-sunken"
          >
            رفتن به وب‌سایت رسمی
            <ArrowUpLeft className="size-4 text-teal" aria-hidden="true" />
          </a>
        </div>

        <nav aria-label="پیوندهای مهم" className="md:col-span-3">
          <h2 className="type-eyebrow mb-5">پیوندهای مهم</h2>
          <ul className="space-y-3 text-sm">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-soft transition-colors hover:text-teal">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/admin/login" className="text-soft transition-colors hover:text-teal">
                ورود مدیران سایت
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="خدمات" className="md:col-span-4">
          <h2 className="type-eyebrow mb-5">دسترسی به خدمات</h2>
          <ul className="space-y-3 text-sm">
            {services.map((s) => (
              <li key={s.id}>
                <a
                  href={s.href}
                  target={s.openInNewTab ? "_blank" : undefined}
                  rel={s.openInNewTab ? "noopener noreferrer" : undefined}
                  className="group flex items-baseline justify-between gap-3 text-soft transition-colors hover:text-teal"
                >
                  <span>{s.title}</span>
                  <span className="ltr shrink-0 text-[0.72rem] text-soft transition-colors group-hover:text-teal">
                    {s.host}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-line bg-paper/60">
        <div className="container-page flex flex-col gap-1.5 py-5 text-xs leading-6 text-soft sm:flex-row sm:items-center sm:justify-between">
          <p>© {jalaliYear()} — پروژه بازطراحی وب‌سایت {name} (نمایشی و آموزشی)</p>
          <p>نام و مالکیت معنوی {name} متعلق به خود دانشگاه است.</p>
        </div>
      </div>
    </footer>
  );
}
