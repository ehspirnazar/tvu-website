/** عنوان بخش با «خط اندازه‌گذاری»؛ برچسب وسط خط اطلاعات واقعی بخش را نشان می‌دهد. */
export function SectionHeading({
  id,
  title,
  note,
  dimension,
  inverted,
}: {
  id: string;
  title: string;
  note?: string;
  dimension?: string;
  inverted?: boolean;
}) {
  return (
    <div className="mb-10 space-y-4">
      <div className={"flex items-center gap-3 " + (inverted ? "text-console-fg/60" : "text-soft")} aria-hidden="true">
        <span className="h-3 w-px bg-current" />
        <span className="h-px flex-1 bg-current opacity-50" />
        {dimension && <span className="text-xs font-semibold">{dimension}</span>}
        <span className="h-px w-10 bg-current opacity-50" />
        <span className="h-3 w-px bg-current" />
      </div>
      <h2 id={id} className={"text-3xl font-black leading-[1.4] sm:text-4xl " + (inverted ? "text-console-fg" : "")}>{title}</h2>
      {note && <p className={"max-w-2xl leading-8 " + (inverted ? "text-console-fg/75" : "text-soft")}>{note}</p>}
    </div>
  );
}
