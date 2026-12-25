import DOMPurify from "isomorphic-dompurify";
import type { ContentFormat } from "@/models/enums";
import { parseContent } from "@/lib/utils/content";

/**
 * قالب‌بندی مجاز متن غنی (خروجی ویرایشگر Tiptap).
 * هر تگ یا ویژگی خارج از این فهرست حذف می‌شود تا HTML ذخیره‌شده و رندرشده امن بماند.
 */
export const RICH_TEXT_ALLOWED_TAGS = [
  "p",
  "br",
  "h2",
  "h3",
  "strong",
  "em",
  "u",
  "s",
  "code",
  "pre",
  "blockquote",
  "ul",
  "ol",
  "li",
  "a",
  "hr",
] as const;

const RICH_TEXT_ALLOWED_ATTR = ["href", "target", "rel", "title"] as const;

const SANITIZE_CONFIG = {
  ALLOWED_TAGS: [...RICH_TEXT_ALLOWED_TAGS],
  ALLOWED_ATTR: [...RICH_TEXT_ALLOWED_ATTR],
  ALLOW_ARIA_ATTR: false,
  ALLOW_DATA_ATTR: false,
  FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form", "input", "button", "img", "svg", "math", "video", "audio", "source"],
};

const HOOK_KEY = "__tvuRichTextHookInstalled";
const BLOCK_TAGS = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "LI", "BLOCKQUOTE", "PRE", "DIV", "HR"]);

function ensureSanitizeHook() {
  const store = globalThis as unknown as Record<string, boolean | undefined>;
  if (store[HOOK_KEY]) return;
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName !== "A") return;
    const href = node.getAttribute("href");
    if (!href) {
      node.removeAttribute("target");
      node.removeAttribute("rel");
      return;
    }
    if (/^(https?:)?\/\//i.test(href)) {
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer nofollow");
    } else {
      node.removeAttribute("target");
      node.setAttribute("rel", "noopener noreferrer");
    }
  });
  store[HOOK_KEY] = true;
}

/** پاک‌سازی HTML با فهرست مجاز سخت‌گیرانه؛ برای نوشتن در دیتابیس و نیز رندر دفاعی. */
export function sanitizeRichHtml(dirty: string): string {
  if (typeof dirty !== "string" || dirty.length === 0) return "";
  ensureSanitizeHook();
  try {
    return DOMPurify.sanitize(dirty, SANITIZE_CONFIG).trim();
  } catch {
    return "";
  }
}

function fragmentToPlainText(fragment: Node): string {
  let out = "";
  const visit = (node: Node, isRoot = false) => {
    if (node.nodeType === 3) {
      out += node.nodeValue ?? "";
      return;
    }
    if (node.nodeType !== 1 && !isRoot) return;
    if (!isRoot) {
      const el = node as Element;
      const tag = el.tagName.toUpperCase();
      if (tag === "BR") {
        out += "\n";
        return;
      }
      if (BLOCK_TAGS.has(tag) && out && !out.endsWith("\n")) out += "\n";
      for (const child of Array.from(node.childNodes)) visit(child);
      if (BLOCK_TAGS.has(tag) && !out.endsWith("\n")) out += "\n";
      return;
    }
    for (const child of Array.from(node.childNodes)) visit(child);
  };
  visit(fragment, true);
  return out
    .split("\n")
    .map((line) => line.replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

/** استخراج متن ساده از HTML پاک‌شده برای جست‌وجو (contentText) و اعتبارسنجی طول. */
export function richTextToPlainText(html: string): string {
  const clean = sanitizeRichHtml(html);
  if (!clean) return "";
  ensureSanitizeHook();
  try {
    const fragment = DOMPurify.sanitize(clean, {
      ...SANITIZE_CONFIG,
      RETURN_DOM_FRAGMENT: true,
    }) as unknown as Node;
    return fragmentToPlainText(fragment);
  } catch {
    return "";
  }
}

export type PreparedContent = {
  content: string;
  contentText: string;
  contentFormat: ContentFormat;
};

/** آماده‌سازی محتوای قابل ذخیره: HTML در سمت سرور پاک‌سازی و متن ساده‌اش استخراج می‌شود. */
export function prepareStoredContent(format: unknown, content: string): PreparedContent {
  if (format === "html") {
    const clean = sanitizeRichHtml(content);
    return { content: clean, contentText: richTextToPlainText(clean), contentFormat: "html" };
  }
  return { content, contentText: content, contentFormat: "plain" };
}

export function contentTextLength(content: string, format: unknown): number {
  if (format === "html") return richTextToPlainText(content).length;
  return content.trim().length;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** تبدیل محتوای سادهٔ قدیمی به HTML سازگار با ویرایشگر (برای بارگذاری در فرم ویرایش). */
export function contentToEditorHtml(content: string, format?: ContentFormat | string): string {
  if (format === "html") return sanitizeRichHtml(content);
  if (!content.trim()) return "";
  return parseContent(content)
    .map((b) =>
      b.type === "h"
        ? `<h2>${escapeHtml(b.text)}</h2>`
        : b.type === "ul"
          ? `<ul>${b.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
          : `<p>${escapeHtml(b.text)}</p>`,
    )
    .join("");
}
