import { cn } from "@/lib/utils/cn";

/** عنوان بخش: برچسب بالای عنوان اطلاعات واقعی بخش را نشان می‌دهد. */
export function SectionHeading({
  id,
  title,
  note,
  dimension,
  inverted,
  className,
}: {
  id: string;
  title: string;
  note?: string;
  dimension?: string;
  inverted?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("mb-10", className)}>
      {dimension && <p className={cn("type-eyebrow mb-3", inverted && "text-console-fg/70")}>{dimension}</p>}
      <h2 id={id} className={cn("type-h2", inverted ? "text-console-fg" : "text-ink")}>
        {title}
      </h2>
      {note && (
        <p className={cn("mt-3 max-w-2xl leading-8", inverted ? "text-console-fg/70" : "text-soft")}>{note}</p>
      )}
    </div>
  );
}
