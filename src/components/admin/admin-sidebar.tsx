"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, History, LayoutDashboard, Menu, UserCog, X, ExternalLink } from "lucide-react";
import { LogoMark } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils/cn";

const ITEMS = [
  { href: "/admin/dashboard", label: "داشبورد", icon: LayoutDashboard },
  { href: "/admin/news", label: "مدیریت اخبار", icon: FileText },
  { href: "/admin/logs", label: "گزارش فعالیت‌ها", icon: History },
  { href: "/admin/profile", label: "پروفایل من", icon: UserCog },
];

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="منوی پنل مدیریت" className="space-y-1">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold transition-colors",
              active ? "bg-brand text-brand-fg" : "text-ink hover:bg-sunken",
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
      <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-soft hover:bg-sunken">
        <ExternalLink className="size-5" aria-hidden="true" />
        مشاهده وب‌سایت
      </a>
    </nav>
  );
}

export function AdminSidebar({ username, footer }: { username: string; footer: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [last, setLast] = useState(pathname);
  if (last !== pathname) {
    setLast(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const panel = (
    <div className="flex h-full flex-col gap-6 p-5">
      <div className="flex items-center gap-3">
        <LogoMark className="size-10" />
        <div className="leading-tight">
          <p className="font-extrabold">پنل مدیریت</p>
          <p className="ltr text-xs text-soft">@{username}</p>
        </div>
      </div>
      <Nav onNavigate={() => setOpen(false)} />
      <div className="mt-auto space-y-3 border-t border-line pt-4">
        <div className="flex items-center justify-between"><span className="text-sm font-semibold text-soft">حالت نمایش</span><ThemeToggle /></div>
        {footer}
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 border-e border-line bg-surface lg:block">{panel}</aside>

      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
        <div className="flex items-center gap-2"><LogoMark className="size-8" /><span className="font-extrabold">پنل مدیریت</span></div>
        <button type="button" onClick={() => setOpen(true)} aria-label="باز کردن منو" aria-expanded={open} className="inline-flex size-10 items-center justify-center rounded-lg border border-line">
          <Menu className="size-5" aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="منوی پنل">
          <button type="button" aria-label="بستن منو" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 start-0 w-72 max-w-[85vw] bg-surface shadow-2xl">
            <button type="button" onClick={() => setOpen(false)} aria-label="بستن" className="absolute end-3 top-3 inline-flex size-9 items-center justify-center rounded-lg border border-line"><X className="size-4" aria-hidden="true" /></button>
            {panel}
          </div>
        </div>
      )}
    </>
  );
}
