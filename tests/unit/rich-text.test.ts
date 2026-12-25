import { describe, expect, it } from "vitest";
import {
  contentToEditorHtml,
  prepareStoredContent,
  richTextToPlainText,
  sanitizeRichHtml,
} from "@/lib/content/rich-text";
import { normalizeLinkHref } from "@/lib/content/link";
import { isAnnouncementPublic, publicAnnouncementWhere, publicEventWhere } from "@/lib/content/public-visibility";
import { announcementSchema, eventSchema } from "@/lib/validations/content";
import { newsSchema } from "@/lib/validations/news";

const LONG_HTML = `<p>${"این متن کامل آزمایشی برای بررسی اعتبارسنجی محتوای غنی است. ".repeat(2)}</p>`;

describe("sanitizeRichHtml", () => {
  it("اسکریپت، رویدادهای درون‌خطی، iframe و پیوند خطرناک را حذف می‌کند", () => {
    const dirty = [
      '<p onclick="alert(1)">سلام <strong>دنیا</strong></p>',
      "<script>alert('xss')</script>",
      '<img src="x" onerror="alert(1)">',
      '<iframe src="https://evil.example"></iframe>',
      '<a href="javascript:alert(1)">لینک بد</a>',
      '<p style="background:url(javascript:alert(1))">متن</p>',
    ].join("");
    const clean = sanitizeRichHtml(dirty);
    expect(clean).not.toMatch(/script|onerror|onclick|iframe|javascript:|style=/i);
    expect(clean).toContain("<strong>دنیا</strong>");
    expect(clean).toContain("لینک بد");
  });

  it("پیوند امن را با target و rel محافظت‌شده نگه می‌دارد", () => {
    const clean = sanitizeRichHtml('<p><a href="https://example.com/a" target="_blank">پیوند</a></p>');
    expect(clean).toContain('href="https://example.com/a"');
    expect(clean).toContain('target="_blank"');
    expect(clean).toContain("noopener");
    expect(clean).toContain("noreferrer");
  });

  it("تگ‌های مجاز فرمت‌دهی را حفظ می‌کند", () => {
    const html =
      "<h2>عنوان</h2><h3>زیرعنوان</h3><p><em>مورب</em> <u>زیرخط</u> <s>خط‌خورده</s></p><ul><li>یک</li></ul><ol><li>دو</li></ol><blockquote><p>نقل</p></blockquote><hr>";
    expect(sanitizeRichHtml(html)).toBe(html);
  });

  it("ورودی غیر رشته یا خالی، رشته خالی برمی‌گرداند", () => {
    expect(sanitizeRichHtml("")).toBe("");
    expect(sanitizeRichHtml("   ")).toBe("");
  });
});

describe("richTextToPlainText و prepareStoredContent", () => {
  it("متن ساده را از HTML استخراج می‌کند و موجودیت‌ها را رمزگشایی می‌کند", () => {
    const text = richTextToPlainText("<p>سلام &amp; دنیا</p><p>خط دوم<br>خط سوم</p><ul><li>یک</li><li>دو</li></ul>");
    expect(text).toContain("سلام & دنیا");
    expect(text).toContain("خط دوم\nخط سوم");
    expect(text).toContain("یک\nدو");
    expect(text).not.toMatch(/<[^>]+>/);
  });

  it("قالب html را پاک‌سازی و contentText را استخراج می‌کند", () => {
    const prepared = prepareStoredContent("html", '<p>متن <strong>امن</strong></p><script>alert(1)</script>');
    expect(prepared.contentFormat).toBe("html");
    expect(prepared.content).not.toContain("<script");
    expect(prepared.contentText).toBe("متن امن");
  });

  it("قالب plain محتوای قبلی را بدون تغییر نگه می‌دارد", () => {
    const raw = "متن ساده قبلی با ## زیرعنوان";
    const prepared = prepareStoredContent(undefined, raw);
    expect(prepared).toEqual({ content: raw, contentText: raw, contentFormat: "plain" });
  });

  it("محتوای ساده قدیمی برای ویرایشگر به HTML ساختاری تبدیل می‌شود", () => {
    const html = contentToEditorHtml("پاراگراف اول\n\n## عنوان\n- یک\n- دو");
    expect(html).toBe("<p>پاراگراف اول</p><h2>عنوان</h2><ul><li>یک</li><li>دو</li></ul>");
    expect(contentToEditorHtml("<p>از قبل HTML</p>", "html")).toBe("<p>از قبل HTML</p>");
    expect(contentToEditorHtml('<p onclick="x()">سالم</p><script>bad()</script>', "html")).toBe("<p>سالم</p>");
  });
});

describe("normalizeLinkHref", () => {
  it.each([
    ["https://example.com/a", "https://example.com/a"],
    ["example.com/path", "https://example.com/path"],
    ["/news", "/news"],
    ["#services", "#services"],
    ["mailto:info@example.com", "mailto:info@example.com"],
    ["javascript:alert(1)", null],
    ["data:text/html;base64,AAAA", null],
    ["//evil.example", null],
    ["https://bad example.com", null],
    ["", null],
  ])("%s → %s", (input, expected) => {
    expect(normalizeLinkHref(input)).toBe(expected);
  });
});

describe("اعتبارسنجی contentFormat", () => {
  const validNews = {
    title: "عنوان معتبر خبر",
    slug: "valid-slug",
    excerpt: "این خلاصه‌ی معتبر خبر برای تست اعتبارسنجی است.",
    content: LONG_HTML,
    contentFormat: "html" as const,
    image: "",
    publisher: "روابط عمومی",
    categoryId: "64b7f0c2a1b2c3d4e5f60718",
    status: "DRAFT" as const,
    isFeatured: false,
  };

  it("HTML با متن کافی پذیرفته می‌شود", () => {
    expect(newsSchema.safeParse(validNews).success).toBe(true);
  });

  it("HTML با متن قابل‌نمایش کم رد می‌شود حتی اگر طول تگ‌ها زیاد باشد", () => {
    const r = newsSchema.safeParse({ ...validNews, content: "<p><strong>کوتاه</strong></p>" });
    expect(r.success).toBe(false);
    const paths = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(paths).toContain("content");
  });

  it("قالب نامعتبر رد می‌شود", () => {
    expect(newsSchema.safeParse({ ...validNews, contentFormat: "markdown" }).success).toBe(false);
  });

  it("اطلاعیه و رویداد نیز قالب html را می‌پذیرند", () => {
    const baseAnnouncement = {
      title: "اطلاعیه آزمایشی معتبر",
      slug: "valid-announcement",
      summary: "این خلاصه‌ی معتبر اطلاعیه برای تست اعتبارسنجی است.",
      content: LONG_HTML,
      contentFormat: "html" as const,
      image: "",
      priority: "normal" as const,
      isPinned: false,
      expiresAt: "",
      status: "DRAFT" as const,
    };
    expect(announcementSchema.safeParse(baseAnnouncement).success).toBe(true);
    expect(announcementSchema.safeParse({ ...baseAnnouncement, content: "<p>کم</p>" }).success).toBe(false);
    const baseEvent = {
      title: "رویداد آزمایشی معتبر",
      slug: "valid-event",
      summary: "این خلاصه‌ی معتبر رویداد برای تست اعتبارسنجی است.",
      content: LONG_HTML,
      contentFormat: "html" as const,
      image: "",
      startAt: "2026-12-25T10:00:00.000Z",
      endAt: "2026-12-25T12:00:00.000Z",
      location: "سالن اصلی",
      status: "DRAFT" as const,
    };
    expect(eventSchema.safeParse(baseEvent).success).toBe(true);
    expect(eventSchema.safeParse({ ...baseEvent, content: "<p>کم</p>" }).success).toBe(false);
  });
});

describe("public-visibility", () => {
  const now = new Date("2026-12-25T12:00:00.000Z");

  it("فیلتر عمومی اطلاعیه، منقضی‌شده‌ها را حذف می‌کند", () => {
    const where = publicAnnouncementWhere(now);
    expect(where.status).toBe("PUBLISHED");
    expect(where.deletedAt).toBeNull();
    expect(where.publishedAt).toEqual({ $lte: now });
    expect(where.$or).toEqual([{ expiresAt: null }, { expiresAt: { $gt: now } }]);
  });

  it("فیلتر عمومی رویداد فقط انتشار گذشته و حذف‌نشده", () => {
    const where = publicEventWhere(now);
    expect(where).toEqual({ status: "PUBLISHED", deletedAt: null, publishedAt: { $lte: now } });
  });

  it("isAnnouncementPublic مرز انقضا را دقیق بررسی می‌کند", () => {
    const base = { status: "PUBLISHED", deletedAt: null, publishedAt: new Date(now.getTime() - 1000) };
    expect(isAnnouncementPublic({ ...base, expiresAt: null }, now)).toBe(true);
    expect(isAnnouncementPublic({ ...base, expiresAt: new Date(now.getTime() + 1000) }, now)).toBe(true);
    expect(isAnnouncementPublic({ ...base, expiresAt: new Date(now.getTime() - 1000) }, now)).toBe(false);
    expect(isAnnouncementPublic({ ...base, expiresAt: now }, now)).toBe(false);
    expect(isAnnouncementPublic({ ...base, status: "DRAFT" }, now)).toBe(false);
    expect(isAnnouncementPublic({ ...base, deletedAt: now }, now)).toBe(false);
  });
});
