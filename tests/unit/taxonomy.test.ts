import { describe, expect, it } from "vitest";
import {
  educationCategorySchema,
  hostFromHref,
  parseSkills,
  quickLinkSchema,
} from "@/lib/validations/taxonomy";

const validCategory = {
  title: "حوزه آزمایشی معتبر",
  slug: "test-category",
  summary: "این خلاصه معتبر حوزه برای تست است.",
  description: "این توضیحات معتبر حوزه آموزشی برای تست اعتبارسنجی است.",
  skills: "شبکه\nبرنامه‌نویسی، امنیت",
  icon: "cpu" as const,
  image: "",
  order: 10,
  isActive: true,
};

const validQuickLink = {
  title: "سمیاد آزمایشی",
  description: "توضیح کوتاه برای لینک آزمایشی",
  href: "https://samyad.tvu.ac.ir/path?x=1",
  icon: "video" as const,
  order: 5,
  isActive: true,
  openInNewTab: true,
};

describe("educationCategorySchema", () => {
  it("ورودی معتبر را می‌پذیرد و slug را کوچک می‌کند", () => {
    const r = educationCategorySchema.safeParse({ ...validCategory, slug: "MyCategory" });
    expect(r.success).toBe(true);
    expect(r.success && r.data.slug).toBe("mycategory");
  });

  it("فیلدهای نامعتبر را رد می‌کند", () => {
    const r = educationCategorySchema.safeParse({
      ...validCategory,
      title: "ab",
      slug: "bad slug",
      summary: "کوتاه",
      description: "کم",
      icon: "HACKED",
    });
    expect(r.success).toBe(false);
    const paths = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["title", "slug", "summary", "description", "icon"]));
  });

  it("ترتیب نمایش باید عدد صحیح نامنفی باشد", () => {
    for (const order of [-1, 1.5, Number.NaN, 10000]) {
      expect(educationCategorySchema.safeParse({ ...validCategory, order }).success).toBe(false);
    }
    expect(educationCategorySchema.safeParse({ ...validCategory, order: 0 }).success).toBe(true);
  });

  it("نشانی تصویر فقط از مسیرهای مجاز یا https پذیرفته می‌شود", () => {
    expect(educationCategorySchema.safeParse({ ...validCategory, image: "/api/media/images/a.webp" }).success).toBe(true);
    expect(educationCategorySchema.safeParse({ ...validCategory, image: "https://example.com/a.png" }).success).toBe(true);
    expect(educationCategorySchema.safeParse({ ...validCategory, image: "javascript:alert(1)" }).success).toBe(false);
    expect(educationCategorySchema.safeParse({ ...validCategory, image: "data:image/png;base64,AAAA" }).success).toBe(false);
  });

  it("فهرست مهارت‌های بیش از حد یا مهارت طولانی را رد می‌کند", () => {
    const many = Array.from({ length: 31 }, (_, i) => `مهارت ${i + 1}`).join("\n");
    expect(educationCategorySchema.safeParse({ ...validCategory, skills: many }).success).toBe(false);
    expect(educationCategorySchema.safeParse({ ...validCategory, skills: "x".repeat(81) }).success).toBe(false);
  });
});

describe("parseSkills", () => {
  it("مهارت‌ها را با خط جدید، ویرگول انگلیسی و فارسی جدا و یکتا می‌کند", () => {
    expect(parseSkills(" شبکه \n برنامه‌نویسی، امنیت, شبکه\n\n ")).toEqual(["شبکه", "برنامه‌نویسی", "امنیت"]);
    expect(parseSkills("")).toEqual([]);
  });
});

describe("quickLinkSchema", () => {
  it("ورودی معتبر را می‌پذیرد و توضیح خالی را مجاز می‌داند", () => {
    expect(quickLinkSchema.safeParse(validQuickLink).success).toBe(true);
    expect(quickLinkSchema.safeParse({ ...validQuickLink, description: "" }).success).toBe(true);
    expect(quickLinkSchema.safeParse({ ...validQuickLink, href: "http://example.com/a" }).success).toBe(true);
  });

  it("نشانی‌های ناامن یا نامعتبر را رد می‌کند", () => {
    for (const href of [
      "javascript:alert(1)",
      "ftp://example.com/a",
      "//evil.com/a.png",
      "https://exa mple.com",
      "https://",
      "example.com",
      "",
    ]) {
      expect(quickLinkSchema.safeParse({ ...validQuickLink, href }).success).toBe(false);
    }
  });

  it("آیکون نامعتبر و ترتیب نامعتبر را رد می‌کند", () => {
    expect(quickLinkSchema.safeParse({ ...validQuickLink, icon: "HACKED" }).success).toBe(false);
    expect(quickLinkSchema.safeParse({ ...validQuickLink, order: -5 }).success).toBe(false);
    expect(quickLinkSchema.safeParse({ ...validQuickLink, order: 2.5 }).success).toBe(false);
  });

  it("hostFromHref دامنه و درگاه را برمی‌گرداند", () => {
    expect(hostFromHref("https://samyad.tvu.ac.ir:8443/path")).toBe("samyad.tvu.ac.ir:8443");
    expect(hostFromHref("http://example.com")).toBe("example.com");
  });
});
