/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils/cn";

/** تصویر خبر؛ برای نشانی‌های دلخواه مدیر (محلی یا https) از img ساده استفاده می‌شود. */
export function NewsImage({ src, alt = "", className, priority }: { src: string | null; alt?: string; className?: string; priority?: boolean }) {
  if (!src) {
    return (
      <div className={cn("bg-blueprint flex items-center justify-center bg-sunken text-soft", className)} aria-hidden="true">
        <svg viewBox="0 0 48 48" className="size-12 opacity-50"><path d="M24 3 42 13.5v21L24 45 6 34.5v-21Z" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={cn("object-cover", className)}
    />
  );
}
