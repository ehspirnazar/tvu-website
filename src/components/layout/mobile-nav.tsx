"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ExternalLink, Menu, Search, X } from "lucide-react";
import { SERVICES } from "@/content/site";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./logo";

/** منوی موبایل: صفحه‌ی تمام‌قد مستقل (نه نسخه کوچک‌شده‌ی منوی دسکتاپ). */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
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
        className="inline-flex size-10 items-center justify-center rounded-lg border border-line bg-surface"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>

      {open && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="منوی اصلی" className="fixed inset-0 z-[60] flex flex-col bg-paper">
          <div className="flex h-16 items-center justify-between border-b border-line px-5">
            <Logo />
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="بستن منو"
              className="inline-flex size-10 items-center justify-center rounded-lg border border-line bg-surface"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 space-y-8 overflow-y-auto px-5 py-6">
            <form action="/news" role="search" className="relative">
              <label htmlFor="m-search" className="sr-only">جست‌وجو در اخبار</label>
              <input
                id="m-search"
                name="q"
                type="search"
                placeholder="جست‌وجو در اخبار…"
                className="h-12 w-full rounded-xl border border-line bg-surface ps-4 pe-12 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
              <button type="submit" aria-label="جست‌وجو" className="absolute end-1.5 top-1.5 inline-flex size-9 items-center justify-center rounded-lg bg-brand text-brand-fg">
                <Search className="size-4" aria-hidden="true" />
              </button>
            </form>

            <nav aria-label="منوی موبایل">
              <NavLinks orientation="column" onNavigate={() => setOpen(false)} />
            </nav>

            <section aria-labelledby="m-systems">
              <h2 id="m-systems" className="mb-3 text-sm font-bold text-soft">سامانه‌های دانشگاه</h2>
              <ul className="grid gap-2">
                {SERVICES.map((s) => (
                  <li key={s.id}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
                      <span>
                        <span className="block text-sm font-bold">{s.title}</span>
                        <span className="ltr block text-xs text-soft">{s.host}</span>
                      </span>
                      <ExternalLink className="size-4 shrink-0 text-soft" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="flex items-center justify-between border-t border-line px-5 py-4">
            <span className="text-sm font-semibold text-soft">حالت نمایش</span>
            <ThemeToggle />
          </div>
        </div>
      )}
    </>
  );
}
