import { describe, expect, it } from "vitest";
import { normalizePersian, toEn, toFa } from "@/lib/utils/persian";
import { SLUG_REGEX, safeDecode, slugify } from "@/lib/utils/slug";
import { parseContent } from "@/lib/utils/content";
import { diffObjects } from "@/lib/utils/diff";
import { pageCount, parsePage } from "@/lib/utils/pagination";
import { getClientIp } from "@/lib/utils/ip";

describe("persian", () => {
  it("تبدیل ارقام", () => {
    expect(toFa(1405)).toBe("۱۴۰۵");
    expect(toEn("۱۲۳٤")).toBe("1234");
  });
  it("یکسان‌سازی ی و ک عربی", () => {
    expect(normalizePersian("كتاب علي")).toBe("کتاب علی");
  });
});

describe("slug", () => {
  it("حروف فارسی و لاتین را نگه می‌دارد", () => {
    expect(slugify("خبر  جدید: مهارت و اشتغال!")).toBe("خبر-جدید-مهارت-و-اشتغال");
    expect(slugify("Hello World 2026")).toBe("hello-world-2026");
    expect(slugify("نیم‌فاصله")).toBe("نیم-فاصله");
    expect(slugify("خبر ۱۲۳")).toBe("خبر-123");
  });
  it("regex معتبر", () => {
    expect(SLUG_REGEX.test("abc-123")).toBe(true);
    expect(SLUG_REGEX.test("خبر-جدید")).toBe(true);
    expect(SLUG_REGEX.test("bad slug")).toBe(false);
    expect(SLUG_REGEX.test("-bad")).toBe(false);
    expect(SLUG_REGEX.test("a/b")).toBe(false);
  });
  it("safeDecode", () => {
    expect(safeDecode("%D8%AE%D8%A8%D8%B1")).toBe("خبر");
    expect(safeDecode("%E0%A4%A")).toBe("%E0%A4%A");
  });
});

describe("content parser (بدون HTML خام)", () => {
  it("پاراگراف، زیرعنوان و فهرست", () => {
    const blocks = parseContent("متن اول\n\n## عنوان\nزیر آن\n\n- الف\n- ب");
    expect(blocks).toEqual([
      { type: "p", text: "متن اول" },
      { type: "h", text: "عنوان" },
      { type: "p", text: "زیر آن" },
      { type: "ul", items: ["الف", "ب"] },
    ]);
  });
  it("فهرست بلافاصله پس از زیرعنوان", () => {
    expect(parseContent("## گام‌ها\n- الف\n- ب")).toEqual([
      { type: "h", text: "گام‌ها" },
      { type: "ul", items: ["الف", "ب"] },
    ]);
  });
  it("تگ‌ها فقط به‌صورت متن باقی می‌مانند", () => {
    const [b] = parseContent("<script>alert(1)</script>");
    expect(b).toEqual({ type: "p", text: "<script>alert(1)</script>" });
  });
});

describe("diff / pagination / ip", () => {
  it("تفاوت سطح اول", () => {
    expect(diffObjects({ a: 1, b: 2 }, { a: 1, b: 3, c: 4 })).toEqual([
      { key: "b", before: 2, after: 3 },
      { key: "c", before: undefined, after: 4 },
    ]);
    expect(diffObjects(null, { a: 1 })).toHaveLength(1);
  });
  it("صفحه‌بندی", () => {
    expect(parsePage("3")).toBe(3);
    expect(parsePage("-1")).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage(undefined)).toBe(1);
    expect(pageCount(0, 10)).toBe(1);
    expect(pageCount(21, 10)).toBe(3);
  });
  it("IP از هدر", () => {
    expect(getClientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }))).toBe("1.2.3.4");
    expect(getClientIp(new Headers())).toBeNull();
  });
});
