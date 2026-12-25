import { describe, expect, it } from "vitest";
import { announcementSchema, eventSchema } from "@/lib/validations/content";
import { localInputToIso, toLocalInput } from "@/lib/utils/datetime";
import { isContentKind } from "@/lib/content/kinds";

const validAnnouncement = {
  title: "اطلاعیه آزمایشی معتبر",
  slug: "valid-announcement",
  summary: "این خلاصه‌ی معتبر اطلاعیه برای تست اعتبارسنجی است.",
  content: "این متن کامل معتبر اطلاعیه است و طول آن بیشتر از پنجاه کاراکتر خواهد بود.",
  image: "",
  priority: "normal" as const,
  isPinned: false,
  expiresAt: "",
  status: "DRAFT" as const,
};

const validEvent = {
  title: "رویداد آزمایشی معتبر",
  slug: "valid-event",
  summary: "این خلاصه‌ی معتبر رویداد برای تست اعتبارسنجی است.",
  content: "این متن کامل معتبر رویداد است و طول آن بیشتر از پنجاه کاراکتر خواهد بود.",
  image: "",
  startAt: "2026-12-25T10:00:00.000Z",
  endAt: "2026-12-25T12:00:00.000Z",
  location: "سالن اصلی",
  status: "DRAFT" as const,
};

describe("announcementSchema", () => {
  it("ورودی معتبر را می‌پذیرد", () => {
    expect(announcementSchema.safeParse(validAnnouncement).success).toBe(true);
  });

  it("اولویت نامعتبر و تاریخ انقضای نامعتبر را رد می‌کند", () => {
    expect(announcementSchema.safeParse({ ...validAnnouncement, priority: "HACKED" }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...validAnnouncement, expiresAt: "not-a-date" }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...validAnnouncement, expiresAt: "2026-12-30T10:00:00.000Z" }).success).toBe(true);
  });

  it("نشانی تصویر فقط از مسیرهای مجاز یا https", () => {
    expect(announcementSchema.safeParse({ ...validAnnouncement, image: "/api/media/images/a.webp" }).success).toBe(true);
    expect(announcementSchema.safeParse({ ...validAnnouncement, image: "https://example.com/a.png" }).success).toBe(true);
    expect(announcementSchema.safeParse({ ...validAnnouncement, image: "javascript:alert(1)" }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...validAnnouncement, image: "data:image/png;base64,AAAA" }).success).toBe(false);
  });

  it("slug به حروف کوچک نرمال می‌شود", () => {
    const r = announcementSchema.safeParse({ ...validAnnouncement, slug: "MyAnnouncement" });
    expect(r.success && r.data.slug).toBe("myannouncement");
  });
});

describe("eventSchema", () => {
  it("ورودی معتبر را می‌پذیرد (با پایان و مکان اختیاری)", () => {
    expect(eventSchema.safeParse(validEvent).success).toBe(true);
    expect(eventSchema.safeParse({ ...validEvent, endAt: "", location: "" }).success).toBe(true);
  });

  it("شروع الزامی و معتبر است", () => {
    expect(eventSchema.safeParse({ ...validEvent, startAt: "" }).success).toBe(false);
    expect(eventSchema.safeParse({ ...validEvent, startAt: "invalid" }).success).toBe(false);
  });

  it("پایان باید بعد از شروع باشد", () => {
    const r = eventSchema.safeParse({ ...validEvent, endAt: "2026-12-25T09:00:00.000Z" });
    expect(r.success).toBe(false);
    const paths = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(paths).toContain("endAt");
  });

  it("عنوان کوتاه، خلاصه کوتاه و متن کوتاه رد می‌شوند", () => {
    const r = eventSchema.safeParse({ ...validEvent, title: "ab", summary: "کوتاه", content: "کم" });
    expect(r.success).toBe(false);
    const paths = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["title", "summary", "content"]));
  });
});

describe("datetime helpers", () => {
  it("toLocalInput مقدار خالی/نامعتبر را خالی برمی‌گرداند", () => {
    expect(toLocalInput("")).toBe("");
    expect(toLocalInput("invalid")).toBe("");
    expect(toLocalInput(null)).toBe("");
  });

  it("تبدیل ISO به datetime-local و برگشت، همان لحظه را حفظ می‌کند", () => {
    const iso = "2026-12-25T10:30:00.000Z";
    const local = toLocalInput(iso);
    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(new Date(localInputToIso(local)).getTime()).toBe(new Date(iso).getTime());
  });

  it("localInputToIso مقدار نامعتبر را دست‌نخورده برمی‌گرداند", () => {
    expect(localInputToIso("")).toBe("");
    expect(localInputToIso("invalid")).toBe("invalid");
  });
});

describe("content kinds", () => {
  it("فقط اطلاعیه و رویداد را می‌پذیرد", () => {
    expect(isContentKind("announcements")).toBe(true);
    expect(isContentKind("events")).toBe(true);
    expect(isContentKind("news")).toBe(false);
    expect(isContentKind(null)).toBe(false);
  });
});
