import { parseContent } from "@/lib/utils/content";

export function NewsContent({ content }: { content: string }) {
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
