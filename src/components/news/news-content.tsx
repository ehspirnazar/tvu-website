import { parseContent } from "@/lib/utils/content";

export function NewsContent({ content }: { content: string }) {
  const blocks = parseContent(content);
  return (
    <div className="space-y-5 text-[1.05rem] leading-[2.1]">
      {blocks.map((b, i) =>
        b.type === "h" ? (
          <h2 key={i} className="pt-4 text-2xl font-extrabold">{b.text}</h2>
        ) : b.type === "ul" ? (
          <ul key={i} className="list-disc space-y-2 ps-6 marker:text-amber">
            {b.items.map((it, j) => <li key={j}>{it}</li>)}
          </ul>
        ) : (
          <p key={i}>{b.text}</p>
        ),
      )}
    </div>
  );
}
