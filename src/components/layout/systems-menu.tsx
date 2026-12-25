"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ExternalLink, LayoutGrid } from "lucide-react";
import type { PublicServiceLink } from "@/lib/content/public-types";
import { ServiceIcon } from "./service-icon";

export function SystemsMenu({ services }: { services: PublicServiceLink[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="systems-menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-bold text-brand-fg transition-colors hover:bg-brand/90"
      >
        <LayoutGrid className="size-4" aria-hidden="true" />
        سامانه‌ها
        <ChevronDown className={"size-4 transition-transform duration-200 " + (open ? "rotate-180" : "")} aria-hidden="true" />
      </button>
      {open && (
        <div
          id="systems-menu"
          className="absolute end-0 top-[calc(100%+0.65rem)] z-50 w-[21rem] overflow-hidden rounded-2xl border border-line bg-surface p-2 shadow-lift"
        >
          <p className="px-2.5 pb-2 pt-1.5 text-xs font-bold text-soft">سامانه‌های دانشگاه</p>
          <ul>
            {services.map((s) => (
              <li key={s.id}>
                <a
                  href={s.href}
                  target={s.openInNewTab ? "_blank" : undefined}
                  rel={s.openInNewTab ? "noopener noreferrer" : undefined}
                  onClick={() => setOpen(false)}
                  className="group flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-sunken"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-teal-soft text-teal">
                    <ServiceIcon name={s.icon} className="size-[1.1rem]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">{s.title}</span>
                    <span className="ltr block truncate text-xs text-soft">{s.host}</span>
                  </span>
                  <ExternalLink
                    className="size-4 shrink-0 text-soft transition-colors group-hover:text-teal"
                    aria-hidden="true"
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
