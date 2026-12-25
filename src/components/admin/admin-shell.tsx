"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, Eye, ExternalLink, Menu, UserCog, X } from "lucide-react";
import { LogoMark } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { NotificationBell } from "./notification-bell";
import { breadcrumbLabel, NAV_GROUPS } from "./panel-nav";
import { cn } from "@/lib/utils/cn";

function NavLinks({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="منوی پنل مدیریت" className="space-y-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          {!collapsed && <p className="mb-2 px-3 text-xs font-bold text-soft">{group.title}</p>}
          <ul className="space-y-1">
            {group.items.map(({ href, label, icon: Icon, placeholder }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    aria-label={collapsed ? label : undefined}
                    title={collapsed ? (placeholder ? `${label} — به‌زودی` : label) : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold transition-colors",
                      collapsed && "justify-center px-0",
                      active ? "bg-brand text-brand-fg" : placeholder ? "text-soft hover:bg-sunken" : "text-ink hover:bg-sunken",
                    )}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    {!collapsed && (
                      <>
                        <span className="min-w-0 flex-1 truncate">{label}</span>
                        {placeholder && (
                          <span className="rounded-full border border-line bg-sunken px-2 py-0.5 text-[0.65rem] font-bold text-soft">به‌زودی</span>
                        )}
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={collapsed ? "مشاهده وب‌سایت" : undefined}
        title={collapsed ? "مشاهده وب‌سایت" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-soft hover:bg-sunken",
          collapsed && "justify-center px-0",
        )}
      >
        <ExternalLink className="size-5 shrink-0" aria-hidden="true" />
        {!collapsed && "مشاهده وب‌سایت"}
      </a>
    </nav>
  );
}

function ProfileMenu({ username }: { username: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`منوی حساب ${username}`}
        className="flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-bold transition-colors hover:border-line-strong hover:bg-sunken"
      >
        <UserCog className="size-4 shrink-0" aria-hidden="true" />
        <span className="hidden max-w-28 truncate sm:block">{username}</span>
        <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" aria-label="منوی حساب" className="absolute end-0 top-11 z-40 w-56 rounded-xl border border-line bg-surface p-2 shadow-[var(--shadow-lift)]">
          <Link role="menuitem" href="/admin/profile" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-bold transition-colors hover:bg-sunken">
            پروفایل من
          </Link>
          <a
            role="menuitem"
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-bold transition-colors hover:bg-sunken"
          >
            مشاهده وب‌سایت
          </a>
        </div>
      )}
    </div>
  );
}

/**
 * پوسته پنل مدیریت: ستون کناری جمع‌شونده (دسکتاپ) + نوار بالا با مسیر‌نما،
 * ورودی اعلان‌ها، تم و منوی حساب + کشوی موبایل.
 */
export function AdminShell({
  username,
  footer,
  readOnly = false,
  children,
}: {
  username: string;
  footer: React.ReactNode;
  readOnly?: boolean;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const [last, setLast] = useState(pathname);
  if (last !== pathname) {
    setLast(pathname);
    setDrawer(false);
  }
  useEffect(() => {
    if (!drawer) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerCloseRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawer(false);
        return;
      }
      if (e.key !== "Tab" || !drawerRef.current) return;
      const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      previousFocus?.focus();
    };
  }, [drawer]);

  const themeRow = (
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm font-semibold text-soft">حالت نمایش</span>
      <ThemeToggle />
    </div>
  );

  return (
    <div className="min-h-dvh bg-paper">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-brand-fg focus:shadow-lift"
      >
        رفتن به محتوای اصلی
      </a>
      {/* ستون کناری دسکتاپ (جمع‌شونده) */}
      <aside
        aria-label="ستون کناری پنل"
        className={cn(
          "fixed inset-y-0 start-0 z-30 hidden flex-col border-e border-line bg-surface transition-[width] duration-200 lg:flex",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <div className={cn("flex h-full flex-col gap-4", collapsed ? "p-3" : "p-5")}>
          <div className="flex items-center gap-3">
            <LogoMark className="size-10 shrink-0" />
            {!collapsed && (
              <div className="min-w-0 leading-tight">
                <p className="truncate font-extrabold">پنل مدیریت</p>
                <p className="ltr truncate text-xs text-soft">@{username}</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "باز کردن ستون کناری" : "جمع کردن ستون کناری"}
            className="inline-flex size-9 items-center justify-center self-end rounded-lg border border-line text-soft transition-colors hover:bg-sunken"
          >
            {collapsed ? <ChevronLeft className="size-4" aria-hidden="true" /> : <ChevronRight className="size-4" aria-hidden="true" />}
          </button>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <NavLinks collapsed={collapsed} />
          </div>
          {!collapsed && (
            <div className="space-y-3 border-t border-line pt-4">
              {themeRow}
              {footer}
            </div>
          )}
        </div>
      </aside>

      {/* ستون محتوا: نوار بالا + محتوای صفحه */}
      <div className={cn(collapsed ? "lg:ms-16" : "lg:ms-64")}>
        <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              aria-label="باز کردن منو"
              aria-expanded={drawer}
              aria-controls="admin-drawer"
              className="inline-flex size-10 items-center justify-center rounded-lg border border-line transition-colors hover:bg-sunken lg:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <nav aria-label="مسیر صفحه" className="min-w-0 text-sm">
              <ol className="flex items-center gap-1.5">
                <li className="min-w-0">
                  <Link href="/admin/dashboard" className="truncate font-semibold text-soft transition-colors hover:text-teal">پنل مدیریت</Link>
                </li>
                <li aria-hidden="true" className="shrink-0 text-soft/60">/</li>
                <li aria-current="page" className="min-w-0 truncate font-bold">{breadcrumbLabel(pathname)}</li>
              </ol>
            </nav>
            <div className="ms-auto flex items-center gap-2">
              {readOnly ? (
                <span className="inline-flex h-10 items-center gap-2 rounded-lg border border-amber/40 bg-amber/15 px-3 text-sm font-bold text-amber-ink">
                  <Eye className="size-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">فقط‌خواندنی (Demo)</span>
                  <span className="sm:hidden">Demo</span>
                </span>
              ) : (
                <>
                  <NotificationBell />
                  <ProfileMenu username={username} />
                </>
              )}
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main id="admin-main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
          {readOnly && (
            <div
              role="status"
              data-testid="demo-readonly-banner"
              className="mb-6 flex flex-wrap items-start gap-3 rounded-xl border border-amber/40 bg-amber/15 px-4 py-3 text-sm font-medium leading-7 text-amber-ink"
            >
              <Eye className="mt-1 size-4 shrink-0" aria-hidden="true" />
              <p className="min-w-0 flex-1">
                <strong className="font-extrabold">حالت نمایشی (Demo):</strong> داده‌ها نمونه و فقط‌خواندنی هستند؛
                امکان ایجاد، ویرایش، حذف یا تغییر تنظیمات وجود ندارد و هیچ اتصالی به پایگاه داده برقرار نمی‌شود.
              </p>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* کشوی موبایل */}
      {drawer && (
        <div
          id="admin-drawer"
          ref={drawerRef}
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="منوی پنل"
        >
          <button type="button" aria-label="بستن منو" className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 start-0 flex w-72 max-w-[85vw] flex-col gap-4 overflow-y-auto bg-surface p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <LogoMark className="size-10" />
                <div className="leading-tight">
                  <p className="font-extrabold">پنل مدیریت</p>
                  <p className="ltr text-xs text-soft">@{username}</p>
                </div>
              </div>
              <button ref={drawerCloseRef} type="button" onClick={() => setDrawer(false)} aria-label="بستن" className="inline-flex size-9 items-center justify-center rounded-lg border border-line">
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <NavLinks onNavigate={() => setDrawer(false)} />
            <div className="mt-auto space-y-3 border-t border-line pt-4">
              {themeRow}
              {footer}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}