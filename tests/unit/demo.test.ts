import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  DEMO_ADMIN,
  DEMO_ANNOUNCEMENTS,
  DEMO_AUDIT_LOGS,
  DEMO_EVENTS,
  DEMO_NEWS,
  DEMO_NEWS_CATEGORIES,
  demoMatchesQuery,
  getDemoPublicAnnouncements,
  getDemoPublicEvents,
  getDemoPublicNews,
} from "@/lib/demo/fixtures";
import {
  DEMO_READ_ONLY_CODE,
  DEMO_READ_ONLY_MESSAGE,
  DemoReadOnlyError,
  assertNotDemoMode,
  demoReadOnlyResult,
} from "@/lib/demo/guard";
import { FIELDS } from "@/content/fields";
import { SERVICES } from "@/content/site";
import { getDashboardStats } from "@/services/admin-news.service";
import {
  getFeaturedNews,
  getHomeNews,
  getPublishedNewsBySlug,
  getRelatedNews,
  listCategoriesWithCounts,
  listPublishedNews,
} from "@/services/news.service";
import { getPublicAnnouncementBySlug, listPublicAnnouncements } from "@/services/public-announcements.service";
import { getPublicEventBySlug, listPublicEvents } from "@/services/public-events.service";
import { getPublicFieldBySlug, getPublicFields, getPublicServices } from "@/services/public-content.service";
import { getPublicSiteSettings } from "@/services/public-settings.service";
import { LocalStorageAdapter } from "@/lib/storage/local";
import { beginPendingAudit, writeStandaloneAudit } from "@/lib/audit/engine";
import { connectDB, DemoModeDatabaseError } from "@/lib/db/mongoose";
import sitemap from "@/app/sitemap";

const NOW = new Date("2026-12-25T12:00:00.000Z");
const savedEnv: Record<string, string | undefined> = {};

beforeEach(() => {
  savedEnv.APP_MODE = process.env.APP_MODE;
  savedEnv.MONGODB_URI = process.env.MONGODB_URI;
  process.env.APP_MODE = "demo";
  delete process.env.MONGODB_URI;
});

afterEach(() => {
  for (const key of ["APP_MODE", "MONGODB_URI"] as const) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
});

describe("داده‌های نمونه ثابت حالت demo", () => {
  it("شناسه‌ها و شناسه‌های نشانی یکتا و تاریخ‌ها قطعی هستند", () => {
    for (const [label, items] of [
      ["news", DEMO_NEWS],
      ["announcements", DEMO_ANNOUNCEMENTS],
      ["events", DEMO_EVENTS],
      ["audit", DEMO_AUDIT_LOGS],
    ] as const) {
      expect(new Set(items.map((i) => i.id)).size, label).toBe(items.length);
    }
    expect(new Set(DEMO_NEWS.map((n) => n.slug)).size).toBe(DEMO_NEWS.length);
    expect(new Set(DEMO_ANNOUNCEMENTS.map((a) => a.slug)).size).toBe(DEMO_ANNOUNCEMENTS.length);
    expect(new Set(DEMO_EVENTS.map((e) => e.slug)).size).toBe(DEMO_EVENTS.length);
    expect(new Set(DEMO_NEWS_CATEGORIES.map((c) => c.slug)).size).toBe(DEMO_NEWS_CATEGORIES.length);
    expect(DEMO_ADMIN.id).toBe("demo-admin");
    expect(DEMO_ADMIN.permissions).toEqual([]);
    // دو بار فراخوانی با یک زمان ثابت خروجی یکسان می‌دهد.
    expect(getDemoPublicNews(NOW).map((n) => n.id)).toEqual(getDemoPublicNews(NOW).map((n) => n.id));
  });

  it("خبرهای عمومی فقط منتشرشده و منتشرشده در گذشته هستند و نزولی مرتب‌اند", () => {
    const items = getDemoPublicNews(NOW);
    expect(items).toHaveLength(5);
    expect(items.some((n) => n.id === "demo-news-6")).toBe(false);
    expect(items[0].isFeatured).toBe(true);
    const times = items.map((n) => n.publishedAt?.getTime() ?? 0);
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it("اطلاعیه‌های عمومی اطلاعیه منقضی‌شده را حذف و سنجاق‌شده‌ها را اول می‌آورد", () => {
    const items = getDemoPublicAnnouncements(NOW);
    expect(items.map((a) => a.slug)).toEqual([
      "demo-announcement-exam-schedule",
      "demo-announcement-workshop-registration",
      "demo-announcement-library-hours",
    ]);
    expect(items.some((a) => a.slug === "demo-announcement-expired")).toBe(false);
    expect(items[0].isPinned).toBe(true);
  });

  it("رویدادهای عمومی پیش‌نویس را حذف و بر اساس تاریخ شروع صعودی مرتب می‌کند", () => {
    const items = getDemoPublicEvents(NOW);
    expect(items.map((e) => e.slug)).toEqual([
      "demo-event-ict-camp",
      "demo-event-employment-forum",
      "demo-event-solar-workshop",
    ]);
    expect(items.some((e) => e.id === "demo-event-4")).toBe(false);
  });

  it("جست‌وجوی نمونه فارسی/عربی و انگلیسی را یکسان‌سازی می‌کند", () => {
    expect(demoMatchesQuery("كتابخانه", ["تمدید ساعات کاری کتابخانه"])).toBe(true);
    expect(demoMatchesQuery("  شبکه  ", ["کارگاه تخصصی شبکه و امنیت"])).toBe(true);
    expect(demoMatchesQuery("ICT", ["کارگاه تخصصی ICT"])).toBe(true);
    expect(demoMatchesQuery("", [null, undefined])).toBe(true);
    expect(demoMatchesQuery("ناموجود", ["متن دیگر"])).toBe(false);
  });
});

describe("محافظ فقط‌خواندنی حالت demo", () => {
  it("assertNotDemoMode در demo خطای DemoReadOnlyError می‌دهد و در local بی‌اثر است", () => {
    expect(() => assertNotDemoMode()).toThrowError(DemoReadOnlyError);
    try {
      assertNotDemoMode();
    } catch (e) {
      expect((e as DemoReadOnlyError).code).toBe(DEMO_READ_ONLY_CODE);
      expect((e as Error).message).toBe(DEMO_READ_ONLY_MESSAGE);
    }
    process.env.APP_MODE = "local";
    expect(() => assertNotDemoMode()).not.toThrow();
  });

  it("پاسخ یکنواخت رد درخواست شکل ثابت دارد", () => {
    expect(demoReadOnlyResult()).toEqual({
      ok: false,
      code: DEMO_READ_ONLY_CODE,
      message: DEMO_READ_ONLY_MESSAGE,
    });
  });

  it("اتصال به پایگاه داده و ثبت Audit در demo مسدود است", async () => {
    await expect(connectDB()).rejects.toBeInstanceOf(DemoModeDatabaseError);
    const audit = { actorId: "000000000000000000000000", action: "CREATE" as const, entityType: "News" as const, description: "x" };
    await expect(beginPendingAudit(audit)).rejects.toBeInstanceOf(DemoReadOnlyError);
    await expect(writeStandaloneAudit(audit)).rejects.toBeInstanceOf(DemoReadOnlyError);
  });

  it("ذخیره‌سازی محلی در demo هیچ فایلی نمی‌نویسد و حذف نمی‌کند", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "tvu-demo-storage-"));
    try {
      const storage = new LocalStorageAdapter(root);
      const bytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      await expect(storage.save({ bytes, declaredMimeType: "image/png", originalName: "x.png" })).rejects.toBeInstanceOf(
        DemoReadOnlyError,
      );
      expect(await readdir(root)).toEqual([]);
      await expect(storage.delete("images/00000000-0000-0000-0000-000000000000.png")).rejects.toBeInstanceOf(
        DemoReadOnlyError,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

describe("سرویس‌های عمومی در حالت demo (بدون MongoDB)", () => {
  it("صفحه اصلی خبر ویژه را اول برمی‌گرداند و پیش‌نویس ندارد", async () => {
    const home = await getHomeNews(5);
    expect(home).toHaveLength(5);
    expect(home[0].slug).toBe("demo-news-skills-festival");
    expect(home[0].category).toEqual({ name: "مهارت‌آموزی", slug: "skills" });
    expect(home.some((n) => n.id === "demo-news-6")).toBe(false);

    const featured = await getFeaturedNews();
    expect(featured?.slug).toBe("demo-news-skills-festival");

    const two = await getHomeNews(2);
    expect(two.map((n) => n.slug)).toEqual(["demo-news-skills-festival", "demo-news-ict-workshop"]);
  });

  it("فهرست اخبار جست‌وجو، دسته و صفحه‌بندی را پشتیبانی می‌کند", async () => {
    const all = await listPublishedNews({ page: 1, pageSize: 10 });
    expect(all.total).toBe(5);
    expect(all.items).toHaveLength(5);

    const search = await listPublishedNews({ q: "شبکه", page: 1, pageSize: 10 });
    expect(search.total).toBe(1);
    expect(search.items[0].slug).toBe("demo-news-ict-workshop");

    const arabicSearch = await listPublishedNews({ q: "كتابخانه", page: 1, pageSize: 10 });
    expect(arabicSearch.items.map((n) => n.slug)).toEqual(["demo-news-library"]);

    const cat = await listPublishedNews({ category: "student", page: 1, pageSize: 10 });
    expect(cat.total).toBe(2);
    expect(cat.items.map((n) => n.slug)).toEqual(["demo-news-library", "demo-news-admissions"]);

    expect((await listPublishedNews({ category: "missing", page: 1, pageSize: 10 })).total).toBe(0);

    const page2 = await listPublishedNews({ page: 2, pageSize: 2 });
    expect(page2.total).toBe(5);
    expect(page2.items.map((n) => n.slug)).toEqual(["demo-news-library", "demo-news-green-campus"]);

    const cats = await listCategoriesWithCounts();
    expect(Object.fromEntries(cats.map((c) => [c.slug, c.count]))).toEqual({
      ict: 1,
      skills: 1,
      student: 2,
      events: 1,
    });
    expect(cats.reduce((sum, c) => sum + c.count, 0)).toBe(5);
  });

  it("جزئیات خبر و اخبار مرتبط با فیلتر عمومی کار می‌کنند", async () => {
    const html = await getPublishedNewsBySlug("DEMO-NEWS-SKILLS-FESTIVAL");
    expect(html?.title).toBe("آغاز ثبت‌نام جشنواره مهارت‌آموزی دانشگاه ملی مهارت");
    expect(html?.contentFormat).toBe("html");
    expect(html?.category?.slug).toBe("skills");

    const plain = await getPublishedNewsBySlug("demo-news-library");
    expect(plain?.contentFormat).toBe("plain");
    expect(plain?.content).toContain("کتابخانه مرکزی");

    expect(await getPublishedNewsBySlug("demo-news-draft-sports")).toBeNull();
    expect(await getPublishedNewsBySlug("no-such-news")).toBeNull();

    const related = await getRelatedNews("demo-news-3", "demo-cat-student", 3);
    expect(related.map((n) => n.slug)).toEqual([
      "demo-news-admissions",
      "demo-news-skills-festival",
      "demo-news-ict-workshop",
    ]);
    expect(related.some((n) => n.id === "demo-news-3")).toBe(false);
  });

  it("اطلاعیه‌ها و رویدادهای عمومی از داده نمونه با اعمال انقضا/پیش‌نویس می‌آیند", async () => {
    const anns = await listPublicAnnouncements({ page: 1, pageSize: 10 });
    expect(anns.total).toBe(3);
    expect(anns.items[0].slug).toBe("demo-announcement-exam-schedule");
    expect(anns.items[0].priority).toBe("urgent");
    expect(anns.items.some((a) => a.slug === "demo-announcement-expired")).toBe(false);

    const annSearch = await listPublicAnnouncements({ q: "کارگاه", page: 1, pageSize: 10 });
    expect(annSearch.total).toBe(1);
    expect(annSearch.items[0].slug).toBe("demo-announcement-workshop-registration");

    const ann = await getPublicAnnouncementBySlug("demo-announcement-library-hours");
    expect(ann?.contentFormat).toBe("plain");
    expect(ann?.content).toContain("کتابخانه");
    expect(await getPublicAnnouncementBySlug("demo-announcement-expired")).toBeNull();
    expect(await getPublicAnnouncementBySlug("missing")).toBeNull();

    const events = await listPublicEvents({ page: 1, pageSize: 10 });
    expect(events.total).toBe(3);
    expect(events.items.map((e) => e.slug)).toEqual([
      "demo-event-ict-camp",
      "demo-event-employment-forum",
      "demo-event-solar-workshop",
    ]);

    const eventSearch = await listPublicEvents({ q: "اصفهان", page: 1, pageSize: 10 });
    expect(eventSearch.total).toBe(1);
    expect(eventSearch.items[0].slug).toBe("demo-event-solar-workshop");

    const event = await getPublicEventBySlug("demo-event-ict-camp");
    expect(event?.title).toBe("اردوی مهارت‌آموزی فناوری اطلاعات");
    expect(event?.contentFormat).toBe("html");
    expect(await getPublicEventBySlug("demo-event-draft")).toBeNull();
  });

  it("محتوا، تنظیمات و آمار داشبورد بدون پایگاه داده پاسخ می‌دهند", async () => {
    const fields = await getPublicFields();
    expect(fields).toHaveLength(FIELDS.length);
    const field = await getPublicFieldBySlug(FIELDS[0].slug);
    expect(field?.slug).toBe(FIELDS[0].slug);
    expect(await getPublicFieldBySlug("missing-field")).toBeNull();

    const services = await getPublicServices();
    expect(services).toHaveLength(SERVICES.length);

    const settings = await getPublicSiteSettings();
    expect(settings.siteName).toBeTruthy();
    expect(settings.primaryPalette).toBe("blueprint");
    expect(settings.logoUrl).toBeNull();

    const stats = await getDashboardStats();
    expect(stats).toMatchObject({ total: 6, published: 5, drafts: 1, featured: 1, recentActivityCount: 6 });
    expect(stats.recentLogs).toHaveLength(6);
    expect(stats.recentLogs[0].actor.username).toBe("demo");
  });

  it("نقشه سایت مسیرهای نمونه را دارد و پیش‌نویس/منقضی را شامل نمی‌شود", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/news/demo-news-skills-festival"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/announcements/demo-announcement-exam-schedule"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/events/demo-event-ict-camp"))).toBe(true);
    expect(urls.some((u) => u.includes("demo-news-draft-sports"))).toBe(false);
    expect(urls.some((u) => u.includes("demo-announcement-expired"))).toBe(false);
    expect(urls.some((u) => u.includes("demo-event-draft"))).toBe(false);
    expect(urls.some((u) => u.endsWith("/fields/ict"))).toBe(true);
  });
});
