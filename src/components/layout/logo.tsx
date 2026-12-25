import Link from "next/link";
import { SITE } from "@/content/site";
import { cn } from "@/lib/utils/cn";

/** نشان نمادین (غیررسمی): طاق، خورشید و کتاب گشوده. لوگوی رسمی در دسترس نبود. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-11 shrink-0", className)} aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="13" fill="var(--seal)" />
      <path
        d="M11 37V22.5C11 15.6 16.8 10 24 10s13 5.6 13 12.5V37"
        fill="none"
        stroke="var(--seal-fg)"
        strokeOpacity=".3"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="24" cy="20" r="4.4" fill="var(--seal-sun)" />
      <path
        d="M10.5 35.3c4.5-2.5 9-2.5 13.5 0 4.5-2.5 9-2.5 13.5 0v4.4c-4.5-2.5-9-2.5-13.5 0-4.5-2.5-9-2.5-13.5 0Z"
        fill="var(--seal-fg)"
      />
      <path d="M24 33.1v6.6" stroke="var(--seal)" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
  onClick,
  siteName = SITE.name,
  logoUrl = null,
}: {
  href?: string;
  className?: string;
  onClick?: () => void;
  siteName?: string;
  logoUrl?: string | null;
}) {
  const name = siteName.trim() || SITE.name;
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn("group flex min-w-0 items-center gap-3", className)}
      aria-label={`${name} — صفحه اصلی`}
    >
      {logoUrl ? (
        <span className="flex h-11 max-w-[9rem] shrink-0 items-center justify-center overflow-hidden rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoUrl}
            alt=""
            data-testid="site-logo"
            loading="eager"
            decoding="async"
            className="max-h-11 w-auto max-w-full object-contain transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
          />
        </span>
      ) : (
        <LogoMark className="transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0" />
      )}
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-[1.02rem] font-black tracking-tight">{name}</span>
        {name === SITE.name && (
          <span className="ltr mt-0.5 hidden text-[0.66rem] font-semibold uppercase tracking-[0.08em] text-soft sm:block">
            {SITE.nameEn}
          </span>
        )}
      </span>
    </Link>
  );
}
