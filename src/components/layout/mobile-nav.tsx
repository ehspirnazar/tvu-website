"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ExternalLink, Menu, Search, X } from "lucide-react";
import type { PublicServiceLink } from "@/lib/content/public-types";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./logo";
import { ServiceIcon } from "./service-icon";

/** منوی موبایل: صفحه‌ی تمام‌قد مستقل (نه نسخه کوچک‌شده‌ی منوی دسکتاپ). */
export function MobileNav({
  services,
  siteName,
  logoUrl = null,
}: {
  services: PublicServiceLink[];
  siteName?: string;
  logoUrl?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [lastPath, setLastPath] = useState(pathname);

  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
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
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="باز کردن منو"
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-line-strong hover:bg-sunken"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>

      {open && (
        <div
          id="mobile-menu"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="منوی اصلی"
          className="fixed inset-0 z-[60] flex flex-col bg-paper"
        >
          <div className="flex h-[4.25rem] shrink-0 items-center justify-between border-b border-line px-5">
            <Logo onClick={() => setOpen(false)} siteName={siteName} logoUrl={logoUrl} />
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="بستن منو"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-line-strong hover:bg-sunken"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 space-y-8 overflow-y-auto px-5 py-6">
            <form action="/news" role="search" className="relative">
              <label htmlFor="m-search" className="sr-only">
                جست‌وجو در اخبار
              </label>
              <input
                id="m-search"
                name="q"
                type="search"
                placeholder="جست‌وجو در اخبار…"
                className="h-12 w-full rounded-lg border border-line bg-surface ps-4 pe-12 text-sm placeholder:text-soft transition-colors focus:border-ring focus:outline-none"
              />
              <button
                type="submit"
                aria-label="جست‌وجو"
                className="absolute end-1.5 top-1.5 inline-flex size-9 items-center justify-center rounded-md bg-brand text-brand-fg"
              >
                <Search className="size-4" aria-hidden="true" />
              </button>
            </form>

            <nav aria-label="منوی موبایل">
              <NavLinks orientation="column" onNavigate={() => setOpen(false)} />
            </nav>

            <section aria-labelledby="m-systems">
              <h2 id="m-systems" className="type-eyebrow mb-4">
                سامانه‌های دانشگاه
              </h2>
              <ul className="grid gap-2">
                {services.map((s) => (
                  <li key={s.id}>
                    <a
                      href={s.href}
                      target={s.openInNewTab ? "_blank" : undefined}
                      rel={s.openInNewTab ? "noopener noreferrer" : undefined}
                      className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 transition-colors hover:border-line-strong hover:bg-sunken"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-teal-soft text-teal">
                        <ServiceIcon name={s.icon} className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">{s.title}</span>
                        <span className="ltr block truncate text-xs text-soft">{s.host}</span>
                      </span>
                      <ExternalLink className="size-4 shrink-0 text-soft" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="flex shrink-0 items-center justify-between border-t border-line bg-surface px-5 py-4">
            <span className="text-sm font-semibold text-soft">حالت نمایش</span>
            <ThemeToggle />
          </div>
        </div>
      )}
    </>
  );
}
