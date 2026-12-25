import { parseContent } from "@/lib/utils/content";
import { sanitizeRichHtml } from "@/lib/content/rich-text";

/**
 * نمایش متن کامل خبر/اطلاعیه/رویداد.
 * - قالب «html»: ابتدا در سمت سرور با فهرست مجاز سخت‌گیرانه پاک‌سازی و سپس رندر می‌شود (دفاع در عمق).
 * - قالب «plain» یا قدیمی: با تجزیه‌گر بلوک‌های متنی و بدون HTML خام رندر می‌شود.
 */
export function NewsContent({ content, contentFormat }: { content: string; contentFormat?: string }) {
  if (contentFormat === "html") {
    const clean = sanitizeRichHtml(content);
    if (!clean) return null;
    return <div className="rich-content" dangerouslySetInnerHTML={{ __html: clean }} />;
  }

  const blocks = parseContent(content);
  return (
    <div className="space-y-6 text-[1.05rem] leading-[2.15]">
      {blocks.map((b, i) =>
        b.type === "h" ? (
          <h2 key={i} className="mt-10 border-s-[3px] border-amber ps-4 text-2xl font-extrabold first:mt-0">
            {b.text}
          </h2>
        ) : b.type === "ul" ? (
          <ul key={i} className="space-y-2.5 ps-6 marker:text-amber">
            {b.items.map((it, j) => (
              <li key={j} className="list-disc ps-1">
                {it}
              </li>
            ))}
          </ul>
        ) : (
          <p key={i} className="text-ink/90">
            {b.text}
          </p>
        ),
      )}
    </div>
  );
}
