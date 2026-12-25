import { describe, expect, it } from "vitest";
import {
  DEFAULT_SITE_NAME,
  PALETTE_META,
  SECTION_IMAGE_LABELS,
  SITE_PALETTES,
  isLibraryImageUrl,
  isSafePublicImageUrl,
} from "@/lib/content/appearance";
import { appearanceSchema } from "@/lib/validations/appearance";
import { zodFieldErrors } from "@/lib/validations/common";

const MEDIA_ID = "64b7f0c2a1b2c3d4e5f60718";
const LIBRARY_URL = "/api/media/images/123e4567-e89b-12d3-a456-426614174000.png";

const validAppearance = {
  siteName: DEFAULT_SITE_NAME,
  primaryPalette: "blueprint" as const,
  logoMediaId: "",
  heroImageMediaId: MEDIA_ID,
  defaultNewsImageMediaId: "",
  sectionImages: {
    hero: LIBRARY_URL,
    news: "",
    fields: "",
    services: "",
  },
};

describe("appearanceSchema", () => {
  it("ورودی معتبر را می‌پذیرد", () => {
    const r = appearanceSchema.safeParse(validAppearance);
    expect(r.success).toBe(true);
    expect(r.success && r.data.siteName).toBe(DEFAULT_SITE_NAME);
    expect(r.success && r.data.sectionImages.hero).toBe(LIBRARY_URL);
  });

  it("نام سایت خالی، کوتاه یا بیش از حد بلند را رد می‌کند", () => {
    for (const siteName of ["", " ", "ا", "x".repeat(121)]) {
      expect(appearanceSchema.safeParse({ ...validAppearance, siteName }).success, siteName).toBe(false);
    }
  });

  it("نام سایت شامل HTML، آکولاد یا کاراکتر کنترلی را رد می‌کند", () => {
    for (const siteName of [
      "<script>alert(1)</script>",
      "دانشگاه <b>ملی</b>",
      "دانشگاه {x}",
      "دانشگاه\u0000ملی",
      "دانشگاه\u202eملی",
    ]) {
      expect(appearanceSchema.safeParse({ ...validAppearance, siteName }).success, siteName).toBe(false);
    }
  });

  it("نام سایت را trim می‌کند", () => {
    const r = appearanceSchema.safeParse({ ...validAppearance, siteName: "  دانشگاه نمونه  " });
    expect(r.success && r.data.siteName).toBe("دانشگاه نمونه");
  });

  it("فقط پالت‌های تعریف‌شده را می‌پذیرد", () => {
    for (const primaryPalette of SITE_PALETTES) {
      expect(appearanceSchema.safeParse({ ...validAppearance, primaryPalette }).success).toBe(true);
    }
    for (const primaryPalette of ["", "purple", "BLUEPRINT", "red; --brand:#000"]) {
      expect(appearanceSchema.safeParse({ ...validAppearance, primaryPalette }).success).toBe(false);
    }
  });

  it("شناسه رسانه باید خالی یا ObjectId معتبر باشد", () => {
    expect(appearanceSchema.safeParse({ ...validAppearance, logoMediaId: "" }).success).toBe(true);
    expect(appearanceSchema.safeParse({ ...validAppearance, logoMediaId: MEDIA_ID }).success).toBe(true);
    for (const logoMediaId of ["abc", "123", "64b7f0c2a1b2c3d4e5f6071z", "../../etc/passwd"]) {
      expect(appearanceSchema.safeParse({ ...validAppearance, logoMediaId }).success, logoMediaId).toBe(false);
    }
  });

  it("تصاویر بخش‌ها فقط نشانی معتبر کتابخانه رسانه را می‌پذیرند", () => {
    for (const bad of [
      "javascript:alert(1)",
      "data:image/png;base64,AAAA",
      "https://evil.example/x.png",
      "/images/hero.png",
      "/api/media/images/a.webp",
      "/api/media/images/../secret.png",
      "x".repeat(501),
    ]) {
      const r = appearanceSchema.safeParse({
        ...validAppearance,
        sectionImages: { ...validAppearance.sectionImages, news: bad },
      });
      expect(r.success, bad).toBe(false);
    }
  });

  it("خطاهای تودرتو با مسیر کامل گزارش می‌شوند", () => {
    const r = appearanceSchema.safeParse({
      ...validAppearance,
      sectionImages: { ...validAppearance.sectionImages, news: "javascript:alert(1)" },
    });
    expect(r.success).toBe(false);
    if (r.success) return;
    const errors = zodFieldErrors(r.error);
    expect(Object.keys(errors)).toEqual(["sectionImages.news"]);
    expect(errors["sectionImages.news"]).toContain("کتابخانه رسانه");
  });
});

describe("appearance helpers", () => {
  it("SITE_PALETTES و PALETTE_META و برچسب بخش‌ها کامل هستند", () => {
    expect(SITE_PALETTES).toEqual(["blueprint", "teal", "amber"]);
    for (const p of SITE_PALETTES) {
      expect(PALETTE_META[p].label.length).toBeGreaterThan(0);
      expect(PALETTE_META[p].swatches).toHaveLength(3);
      for (const c of PALETTE_META[p].swatches) expect(c).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(Object.keys(SECTION_IMAGE_LABELS)).toEqual(["hero", "news", "fields", "services"]);
    expect(DEFAULT_SITE_NAME).toBe("دانشگاه ملی مهارت");
  });

  it("isLibraryImageUrl فقط نشانی UUID کتابخانه رسانه را می‌پذیرد", () => {
    expect(isLibraryImageUrl(LIBRARY_URL)).toBe(true);
    expect(isLibraryImageUrl("/api/media/images/123e4567-e89b-12d3-a456-426614174000.webp")).toBe(true);
    expect(isLibraryImageUrl("/api/media/images/123e4567-e89b-12d3-a456-426614174000.gif")).toBe(false);
    expect(isLibraryImageUrl("/api/media/images/not-a-uuid.png")).toBe(false);
    expect(isLibraryImageUrl(LIBRARY_URL + "?x=1")).toBe(false);
    expect(isLibraryImageUrl("https://example.com/a.png")).toBe(false);
  });

  it("isSafePublicImageUrl اسکیم‌های ناامن را رد می‌کند", () => {
    expect(isSafePublicImageUrl(LIBRARY_URL)).toBe(true);
    expect(isSafePublicImageUrl("/images/hero.png")).toBe(true);
    expect(isSafePublicImageUrl("https://cdn.example.com/hero.png")).toBe(true);
    expect(isSafePublicImageUrl("javascript:alert(1)")).toBe(false);
    expect(isSafePublicImageUrl("data:image/png;base64,AAAA")).toBe(false);
  });
});
