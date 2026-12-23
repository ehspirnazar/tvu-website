export type ContentBlock =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "ul"; items: string[] };

/**
 * تبدیل متن ساده خبر به بلوک‌های ساختاریافته (بدون HTML خام → بدون XSS).
 * - خط خالی = پاراگراف جدید
 * - خط شروع‌شده با «## » = زیرعنوان
 * - خطوط شروع‌شده با «- » = فهرست
 */
export function parseContent(raw: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  for (const chunk of raw.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    const pushBody = (body: string[]) => {
      if (body.length === 0) return;
      if (body.every((l) => l.startsWith("- "))) blocks.push({ type: "ul", items: body.map((l) => l.slice(2).trim()) });
      else blocks.push({ type: "p", text: body.join(" ") });
    };
    if (lines[0].startsWith("## ")) {
      blocks.push({ type: "h", text: lines[0].slice(3).trim() });
      pushBody(lines.slice(1));
    } else {
      pushBody(lines);
    }
  }
  return blocks;
}
