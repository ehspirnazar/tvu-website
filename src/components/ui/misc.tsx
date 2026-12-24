import Link from "next/link";
import { ChevronLeft, Inbox } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "teal" | "amber" | "success" | "danger";
  className?: string;
}) {
  const tones = {
    neutral: "bg-sunken text-soft border-line",
    teal: "bg-teal-soft text-teal border-teal/20",
    amber: "bg-amber/15 text-amber-ink border-amber/40",
    success: "bg-success-soft text-success border-success/25",
    danger: "bg-danger-soft text-danger border-danger/25",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap items-center rounded-full border px-2.5 py-0.5 text-[0.7rem] font-bold leading-5",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line-strong/70 bg-surface/60 px-6 py-16 text-center">
      <span className="mb-1 flex size-14 items-center justify-center rounded-full bg-sunken text-soft">
        <Inbox className="size-6" aria-hidden="true" />
      </span>
      <p className="text-lg font-extrabold">{title}</p>
      {description && <p className="max-w-md text-sm leading-7 text-soft">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Breadcrumb({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="مسیر صفحه" className="text-xs text-soft sm:text-sm">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex min-w-0 items-center gap-1.5">
            {item.href ? (
              <Link href={item.href} className="transition-colors hover:text-teal">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="line-clamp-1 font-semibold text-ink">
                {item.label}
              </span>
            )}
            {i < items.length - 1 && <ChevronLeft className="size-3.5 shrink-0 text-soft/60" aria-hidden="true" />}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden="true" />;
}
