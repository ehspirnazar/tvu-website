import { describe, expect, it } from "vitest";
import { newsSchema } from "@/lib/validations/news";
import { profileSchema } from "@/lib/validations/profile";
import { loginSchema } from "@/lib/validations/auth";
import { createUserSchema, updateUserSchema } from "@/lib/validations/user";
import { passwordRule } from "@/lib/validations/common";

const validNews = {
  title: "عنوان معتبر خبر",
  slug: "valid-slug",
  excerpt: "این خلاصه‌ی معتبر خبر برای تست اعتبارسنجی است.",
  content: "این متن کامل معتبر خبر است و طول آن بیشتر از پنجاه کاراکتر خواهد بود.",
  image: "",
  publisher: "روابط عمومی",
  categoryId: "64b7f0c2a1b2c3d4e5f60718",
  status: "DRAFT" as const,
  isFeatured: false,
};

describe("newsSchema", () => {
  it("ورودی معتبر را می‌پذیرد", () => {
    expect(newsSchema.safeParse(validNews).success).toBe(true);
  });
  it("فیلدهای نامعتبر را رد می‌کند", () => {
    const r = newsSchema.safeParse({ ...validNews, title: "ab", slug: "bad slug", excerpt: "کوتاه", status: "HACKED" });
    expect(r.success).toBe(false);
    const paths = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["title", "slug", "excerpt", "status"]));
  });
  it("نشانی تصویر: فقط محلی یا https", () => {
    expect(newsSchema.safeParse({ ...validNews, image: "/images/a.svg" }).success).toBe(true);
    expect(newsSchema.safeParse({ ...validNews, image: "https://example.com/a.png" }).success).toBe(true);
    expect(newsSchema.safeParse({ ...validNews, image: "javascript:alert(1)" }).success).toBe(false);
    expect(newsSchema.safeParse({ ...validNews, image: "http://insecure.com/a.png" }).success).toBe(false);
    expect(newsSchema.safeParse({ ...validNews, image: "//evil.com/a.png" }).success).toBe(false);
  });
  it("slug به حروف کوچک نرمال می‌شود", () => {
    const r = newsSchema.safeParse({ ...validNews, slug: "MySlug" });
    expect(r.success && r.data.slug).toBe("myslug");
  });
  it("شناسه دسته‌بندی نامعتبر (غیر ObjectId) رد می‌شود", () => {
    for (const categoryId of ["cat1", "64b7f0c2a1b2c3d4e5f6071", "zzzzzzzzzzzzzzzzzzzzzzzz"]) {
      expect(newsSchema.safeParse({ ...validNews, categoryId }).success).toBe(false);
    }
    expect(newsSchema.safeParse({ ...validNews, categoryId: "64B7F0C2A1B2C3D4E5F60718" }).success).toBe(true);
  });
});

describe("passwordRule", () => {
  it.each([
    ["short1", false],
    ["longenoughbutnodigit", false],
    ["1234567890123", false],
    ["abcdefghi1", true],
    ["رمزعبورفارسی۱۲", true],
  ])("%s → %s", (pw, ok) => {
    expect(passwordRule.safeParse(pw).success).toBe(ok);
  });
});

describe("profileSchema", () => {
  const base = { username: "admin_1", email: "Admin@Example.com", currentPassword: "oldpass12345", newPassword: "", confirmPassword: "" };
  it("بدون تغییر رمز معتبر است و ایمیل کوچک می‌شود", () => {
    const r = profileSchema.safeParse(base);
    expect(r.success && r.data.email).toBe("admin@example.com");
  });
  it("نام کاربری و ایمیل نامعتبر", () => {
    const r = profileSchema.safeParse({ ...base, username: "a b", email: "nope" });
    expect(r.success).toBe(false);
  });
  it("رمز جدید ضعیف، نامطابق یا مساوی رمز فعلی", () => {
    expect(profileSchema.safeParse({ ...base, newPassword: "weak", confirmPassword: "weak" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...base, newPassword: "newpassword123", confirmPassword: "different123" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...base, newPassword: "oldpass12345", confirmPassword: "oldpass12345" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...base, newPassword: "newpassword123", confirmPassword: "newpassword123" }).success).toBe(true);
  });
  it("رمز فعلی الزامی است", () => {
    expect(profileSchema.safeParse({ ...base, currentPassword: "" }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("فیلدهای خالی رد می‌شوند", () => {
    expect(loginSchema.safeParse({ identifier: " ", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ identifier: "admin", password: "x" }).success).toBe(true);
  });
});

describe("user schemas", () => {
  const validCreate = { username: "valid-user", email: "valid-user@example.com", password: "abcdefghi1", role: "AUTHOR" as const, permissions: [], isActive: true };
  it("createUserSchema ورودی معتبر را می‌پذیرد و پیش‌فرض‌ها را تنظیم می‌کند", () => {
    const r = createUserSchema.safeParse({ username: "valid-user", email: "valid-user@example.com", password: "abcdefghi1", role: "AUTHOR" });
    expect(r.success).toBe(true);
    expect(r.success && r.data.permissions).toEqual([]);
    expect(r.success && r.data.isActive).toBe(true);
  });
  it("نقش SUPER_ADMIN رد می‌شود (حساب یگانه و محافظت‌شده)", () => {
    expect(createUserSchema.safeParse({ ...validCreate, role: "SUPER_ADMIN" }).success).toBe(false);
  });
  it("مجوز MANAGE_APPEARANCE رد می‌شود", () => {
    expect(createUserSchema.safeParse({ ...validCreate, role: "ADMIN", permissions: ["MANAGE_APPEARANCE"] }).success).toBe(false);
  });
  it("رمز ضعیف رد می‌شود", () => {
    expect(createUserSchema.safeParse({ ...validCreate, password: "short1" }).success).toBe(false);
  });
  it("updateUserSchema: رمز خالی مجاز (بدون تغییر) و رمز ضعیف رد می‌شود", () => {
    const base = { username: "valid-user", email: "valid-user@example.com", role: "ADMIN" as const, permissions: ["MANAGE_NEWS"], isActive: true };
    expect(updateUserSchema.safeParse({ ...base, newPassword: "" }).success).toBe(true);
    expect(updateUserSchema.safeParse({ ...base, newPassword: "short" }).success).toBe(false);
    expect(updateUserSchema.safeParse({ ...base, newPassword: "resetpass123" }).success).toBe(true);
  });
});
