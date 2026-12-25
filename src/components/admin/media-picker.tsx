"use client";

import { useMemo, useState } from "react";
import { ExternalLink, ImageIcon, ImageOff, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { AppearanceMediaOption } from "@/services/admin-appearance.service";
import { normalizePersian } from "@/lib/utils/persian";
import { middleTruncateFilename } from "@/lib/utils/media";
import { cn } from "@/lib/utils/cn";

type Props = {
  id: string;
  label: string;
  description?: string;
  value: string;
  kind: "id" | "url";
  options: AppearanceMediaOption[];
  onChange: (value: string) => void;
  error?: string;
};

/** انتخاب‌گر تصویر از کتابخانه رسانه با پیش‌نمایش و جست‌وجو (بدون ورود دستی نشانی). */
export function MediaPicker({ id, label, description, value, kind, options, onChange, error }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = useMemo(
    () => options.find((o) => (kind === "id" ? o.id === value : o.url === value)) ?? null,
    [options, kind, value],
  );

  const filtered = useMemo(() => {
    const q = normalizePersian(query).trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => normalizePersian(o.originalName).toLowerCase().includes(q));
  }, [options, query]);

  const openPicker = () => {
    setQuery("");
    setOpen(true);
  };

  const choose = (option: AppearanceMediaOption) => {
    onChange(kind === "id" ? option.id : option.url);
    setOpen(false);
  };

  return (
    <div data-testid={`media-picker-${id}`} className="min-w-0 space-y-2">
      <div>
        <p id={`${id}-label`} className="text-sm font-semibold">
          {label}
        </p>
        {description && !error && (
          <p id={`${id}-desc`} className="mt-0.5 text-xs leading-6 text-soft">
            {description}
          </p>
        )}
      </div>

      {selected ? (
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 rounded-xl border border-line bg-sunken/45 p-2.5 sm:grid-cols-[7rem_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selected.url}
              alt={`پیش‌نمایش ${label}`}
              className="aspect-[4/3] size-full object-cover"
            />
          </div>
          <div className="flex min-w-0 flex-col justify-between gap-2">
            <p className="truncate text-xs font-bold leading-6" title={selected.originalName}>
              {middleTruncateFilename(selected.originalName, 34)}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={openPicker}
                aria-label={`تغییر تصویر ${label}`}
                aria-describedby={description ? `${id}-desc` : undefined}
              >
                تغییر تصویر
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange("")}
                aria-label={`حذف تصویر ${label}`}
                className="text-danger hover:bg-danger-soft"
              >
                حذف تصویر
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          aria-label={`انتخاب تصویر ${label}`}
          aria-describedby={description ? `${id}-desc` : undefined}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors hover:border-teal/60 hover:bg-teal-soft/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            error ? "border-danger/60 bg-danger-soft/30" : "border-line-strong/60 bg-sunken/30",
          )}
        >
          <span className="flex size-10 items-center justify-center rounded-xl border border-line bg-surface text-soft">
            <ImageOff className="size-5" aria-hidden="true" />
          </span>
          <span className="text-sm font-bold">انتخاب از کتابخانه</span>
          <span className="text-xs text-soft">تصویر فعلی: پیش‌فرض</span>
        </button>
      )}

      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={`انتخاب تصویر — ${label}`} wide>
        <div className="space-y-4">
          <div className="relative">
            <label htmlFor={`${id}-search`} className="sr-only">
              جست‌وجوی تصویر
            </label>
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-soft" aria-hidden="true" />
            <input
              id={`${id}-search`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
              }}
              placeholder="جست‌وجو بر اساس نام فایل…"
              className="field-control h-11 ps-10 pe-4 text-sm"
            />
          </div>

          {options.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-sunken/40 p-8 text-center text-sm leading-8 text-soft">
              <ImageIcon className="mx-auto mb-2 size-7 text-soft" aria-hidden="true" />
              هنوز تصویری در کتابخانه رسانه نیست. ابتدا از صفحه کتابخانه رسانه تصویر بارگذاری کنید.
            </div>
          ) : filtered.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-soft">
              تصویری با این نام پیدا نشد.
            </p>
          ) : (
            <ul className="grid max-h-[50vh] grid-cols-2 gap-3 overflow-y-auto pe-1 sm:grid-cols-3">
              {filtered.map((option) => {
                const active = kind === "id" ? option.id === value : option.url === value;
                return (
                  <li key={option.id}>
                    <button
                      type="button"
                      onClick={() => choose(option)}
                      aria-label={`انتخاب تصویر «${option.originalName}»`}
                      aria-pressed={active}
                      className={cn(
                        "group block w-full overflow-hidden rounded-xl border bg-surface text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active ? "border-brand ring-2 ring-brand/30" : "border-line hover:border-teal/60",
                      )}
                    >
                      <span className="block overflow-hidden bg-sunken">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={option.url}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      </span>
                      <span className="block truncate px-2.5 py-2 text-xs font-bold" title={option.originalName}>
                        {middleTruncateFilename(option.originalName, 30)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <a
              href="/admin/media"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-teal hover:text-ink"
            >
              مدیریت کتابخانه رسانه
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              بستن
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
