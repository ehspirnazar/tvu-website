import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { toFa } from "@/lib/utils/persian";

function href(base: string, params: Record<string, string | undefined>, page: number) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}

export function Pagination({
  base,
  params,
  page,
  totalPages,
}: {
  base: string;
  params: Record<string, string | undefined>;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  const pages: Array<number | "…"> = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  const itemCls =
    "inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors";
  return (
    <nav aria-label="صفحه‌بندی" className="flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link
          href={href(base, params, page - 1)}
          rel="prev"
          className={cn(itemCls, "border-line bg-surface hover:border-line-strong hover:bg-sunken")}
        >
          <ChevronRight className="size-4" aria-hidden="true" />
          قبلی
        </Link>
      ) : null}
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-soft" aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(base, params, p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              itemCls,
              p === page
                ? "border-brand bg-brand text-brand-fg"
                : "border-line bg-surface hover:border-line-strong hover:bg-sunken",
            )}
          >
            {toFa(p)}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link
          href={href(base, params, page + 1)}
          rel="next"
          className={cn(itemCls, "border-line bg-surface hover:border-line-strong hover:bg-sunken")}
        >
          بعدی
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Link>
      ) : null}
    </nav>
  );
}
