import Link from "next/link";
import { cn } from "@/lib/utils/cn";

/** نشان نمونه (غیررسمی): مهره‌ی شش‌ضلعی + پیکان رو به بالا. لوگوی رسمی در دسترس نبود. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-10", className)} aria-hidden="true">
      <path d="M24 3 42 13.5v21L24 45 6 34.5v-21Z" fill="var(--brand)" />
      <path d="M24 9.5 36.5 16.7v14.6L24 38.5 11.5 31.3V16.7Z" fill="none" stroke="var(--brand-fg)" strokeOpacity=".35" strokeWidth="1.2" />
      <path d="M24 31V17M17.5 23.5 24 17l6.5 6.5" fill="none" stroke="var(--brand-fg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="15" y="32.5" width="18" height="3" rx="1.5" fill="var(--amber)" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("group flex items-center gap-3", className)} aria-label="دانشگاه ملی مهارت — صفحه اصلی">
      <LogoMark />
      <span className="flex flex-col leading-tight">
        <span className="text-[1.05rem] font-extrabold tracking-tight">دانشگاه ملی مهارت</span>
        <span className="ltr text-[0.7rem] font-medium text-soft">Technological University of Skills</span>
      </span>
    </Link>
  );
}
