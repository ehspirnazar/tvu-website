/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils/cn";

/** تصویر خبر؛ برای نشانی‌های دلخواه مدیر (محلی یا https) از img ساده استفاده می‌شود. */
export function NewsImage({
  src,
  alt = "",
  className,
  priority,
  width = 1200,
  height = 675,
}: {
  src: string | null;
  alt?: string;
  className?: string;
  priority?: boolean;
  width?: number;
  height?: number;
}) {
  if (!src) {
    return (
      <div
        className={cn("bg-placeholder flex items-center justify-center bg-sunken text-soft", className)}
        aria-hidden="true"
      >
        <svg viewBox="0 0 48 48" className="size-11 opacity-55">
          <path
            d="M9 38V23.5C9 15.5 15.6 9 24 9s15 6.5 15 14.5V38"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="24" cy="21" r="4.5" fill="var(--amber)" />
          <path
            d="M11 35.5c4.3-2.4 8.7-2.4 13 0 4.3-2.4 8.7-2.4 13 0v4c-4.3-2.4-8.7-2.4-13 0-4.3-2.4-8.7-2.4-13 0Z"
            fill="currentColor"
          />
        </svg>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={cn("object-cover", className)}
    />
  );
}
