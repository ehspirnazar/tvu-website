"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { SERVICES } from "@/content/site";

export function SystemsMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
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
        type="button"
        aria-expanded={open}
        aria-controls="systems-menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-bold text-brand-fg transition-colors hover:bg-brand/90"
      >
        سامانه‌ها
        <ChevronDown className={"size-4 transition-transform " + (open ? "rotate-180" : "")} aria-hidden="true" />
      </button>
      {open && (
        <ul
          id="systems-menu"
          className="absolute end-0 top-12 z-50 w-80 overflow-hidden rounded-xl border border-line bg-surface p-1.5 shadow-xl"
        >
          {SERVICES.map((s) => (
            <li key={s.id}>
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start justify-between gap-3 rounded-lg px-3 py-2.5 hover:bg-sunken"
              >
                <span>
                  <span className="block text-sm font-bold">{s.title}</span>
                  <span className="ltr block text-xs text-soft">{s.host}</span>
                </span>
                <ExternalLink className="mt-1 size-4 shrink-0 text-soft" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
