import { expect, test } from "@playwright/test";

const DRAFT_NEWS_TITLE = "پیش‌نویس خبر مسابقات ورزشی کارکنان";
const EXPIRED_ANNOUNCEMENT_TITLE = "فراخوان ثبت‌نام دوره پاییزه (منقضی‌شده)";
const DRAFT_EVENT_TITLE = "پیش‌نویس رویداد نمایشی";

test.describe("حالت نمایشی (Demo) — سایت عمومی", () => {
  test("صفحه اصلی RTL است و محتوای نمونه را بدون پیش‌نویس نشان می‌دهد", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("مهارت‌آموزی");

    const heroLink = page.locator('section[aria-labelledby="hero-title"] a[href="/news/demo-news-skills-festival"]');
    await expect(heroLink).toBeVisible();
    await expect(heroLink).toContainText("آغاز ثبت‌نام جشنواره مهارت‌آموزی دانشگاه ملی مهارت");

    await expect(page.locator("#news article")).toHaveCount(5);
    await expect(page.locator("#news article h3 a").first()).toHaveText(
      "آغاز ثبت‌نام جشنواره مهارت‌آموزی دانشگاه ملی مهارت",
    );
    await expect(page.getByText(DRAFT_NEWS_TITLE)).toHaveCount(0);
  });

  test("فهرست اخبار: جست‌وجوی فارسی/عربی، فیلتر دسته و صفحه‌بندی", async ({ page }) => {
    await page.goto("/news");
    await expect(page.getByRole("heading", { level: 1, name: "اخبار و اطلاعیه‌ها" })).toBeVisible();
    await expect(page.locator("main article")).toHaveCount(5);
    await expect(page.getByText(DRAFT_NEWS_TITLE)).toHaveCount(0);

    await page.locator("#news-q").fill("شبکه");
    await page.locator("main").getByRole("button", { name: "جست‌وجو" }).click();
    await expect(page).toHaveURL(/q=/);
    await expect(page.locator("main article")).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "برگزاری کارگاه تخصصی شبکه و امنیت اطلاعات" })).toBeVisible();

    await page.goto("/news?q=" + encodeURIComponent("كتابخانه"));
    await expect(page.locator("main article")).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "تمدید ساعات کاری کتابخانه مرکزی در ایام آزمون‌ها" })).toBeVisible();

    await page.goto("/news?category=student");
    await expect(page.locator("main article")).toHaveCount(2);

    await page.goto("/news?q=" + encodeURIComponent("zzzz-nothing-here"));
    await expect(page.getByText("نتیجه‌ای پیدا نشد")).toBeVisible();
  });

  test("جزئیات خبر: HTML ایمن، لینک خارجی امن، متن ساده و ۴۰۴ برای پیش‌نویس", async ({ page }) => {
    await page.goto("/news/demo-news-skills-festival");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "آغاز ثبت‌نام جشنواره مهارت‌آموزی دانشگاه ملی مهارت",
    );
    await expect(
      page.getByRole("heading", { level: 2, name: "جشنواره مهارت‌آموزی آغاز شد" }),
    ).toBeVisible();
    const external = page.locator('article a[href="https://tvu.ac.ir"]');
    await expect(external).toHaveAttribute("rel", /noopener/);
    await expect(external).toHaveAttribute("target", "_blank");
    await expect(page.getByRole("heading", { name: "اخبار مرتبط" })).toBeVisible();

    await page.goto("/news/demo-news-library");
    await expect(page.locator("article p").filter({ hasText: "کتابخانه مرکزی دانشگاه" })).toBeVisible();

    const draft = await page.goto("/news/demo-news-draft-sports");
    expect(draft?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /پیدا نشد/ })).toBeVisible();

    const missing = await page.goto("/news/no-such-news");
    expect(missing?.status()).toBe(404);
  });

  test("اطلاعیه‌ها: سنجاق‌شده اول، منقضی‌شده حذف و جست‌وجو کار می‌کند", async ({ page }) => {
    await page.goto("/announcements");
    await expect(page.locator("main article")).toHaveCount(3);
    await expect(page.locator("main article").first()).toContainText("برنامه زمانی آزمون‌های پایان ترم نیمسال جاری");
    await expect(page.getByText(EXPIRED_ANNOUNCEMENT_TITLE)).toHaveCount(0);

    await page.locator("#announcements-q").fill("کارگاه");
    await page.locator("main").getByRole("button", { name: "جست‌وجو" }).click();
    await expect(page).toHaveURL(/q=/);
    await expect(page.locator("main article")).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "فراخوان ثبت‌نام کارگاه‌های مهارت‌افزایی زمستان" })).toBeVisible();

    await page.goto("/announcements/demo-announcement-exam-schedule");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("برنامه زمانی آزمون‌های پایان ترم نیمسال جاری");
    await expect(page.getByText("سنجاق‌شده").first()).toBeVisible();
    await expect(page.locator("article")).toContainText("برنامه زمانی آزمون‌های پایان ترم از طریق سامانه آموزشی");

    await page.goto("/announcements/demo-announcement-library-hours");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("تمدید ساعت کاری کتابخانه و سالن مطالعه");

    const expired = await page.goto("/announcements/demo-announcement-expired");
    expect(expired?.status()).toBe(404);
  });

  test("رویدادها: ترتیب تاریخ، جست‌وجو بر اساس مکان و ۴۰۴ برای پیش‌نویس", async ({ page }) => {
    await page.goto("/events");
    await expect(page.locator("main article")).toHaveCount(3);
    const titles = await page.locator("main article h2").allTextContents();
    expect(titles.map((t) => t.trim())).toEqual([
      "اردوی مهارت‌آموزی فناوری اطلاعات",
      "همایش کارآفرینی و اشتغال دانش‌آموختگان",
      "کارگاه طراحی سامانه‌های خورشیدی",
    ]);
    await expect(page.getByText(DRAFT_EVENT_TITLE)).toHaveCount(0);

    await page.locator("#events-q").fill("اصفهان");
    await page.locator("main").getByRole("button", { name: "جست‌وجو" }).click();
    await expect(page).toHaveURL(/q=/);
    await expect(page.locator("main article")).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "کارگاه طراحی سامانه‌های خورشیدی" })).toBeVisible();

    await page.goto("/events/demo-event-ict-camp");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("اردوی مهارت‌آموزی فناوری اطلاعات");
    await expect(page.locator("article")).toContainText("مشهد — پردیس دانشگاهی");
    await expect(page.locator("article")).toContainText("اردوی مهارت‌آموزی فناوری اطلاعات با تمرکز بر پروژه‌های عملی");

    const draft = await page.goto("/events/demo-event-draft");
    expect(draft?.status()).toBe(404);
  });

  test("نقشه سایت مسیرهای نمونه را دارد و پیش‌نویس/منقضی را شامل نمی‌شود", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const xml = await res.text();
    expect(xml).toMatch(/\/news\/demo-news-skills-festival/);
    expect(xml).toMatch(/\/announcements\/demo-announcement-exam-schedule/);
    expect(xml).toMatch(/\/events\/demo-event-ict-camp/);
    expect(xml).toMatch(/\/fields\/ict/);
    expect(xml).not.toContain("demo-news-draft-sports");
    expect(xml).not.toContain("demo-announcement-expired");
    expect(xml).not.toContain("demo-event-draft");
  });

  test("حوزه‌های آموزشی ثابت بدون دیتابیس کار می‌کنند", async ({ page }) => {
    await page.goto("/fields/ict");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("فناوری اطلاعات");
  });

  test("QA: canonical/OG، لینک پرش و alt تصاویر در حالت نمایشی", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/images\/og-cover\.png$/);
    const missingAlt = await page.evaluate(
      () => Array.from(document.querySelectorAll("img")).filter((img) => !img.hasAttribute("alt")).length,
    );
    expect(missingAlt).toBe(0);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "رفتن به محتوای اصلی" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });
});

test.describe("حالت نمایشی (Demo) — پنل مدیریت فقط‌خواندنی", () => {
  test("صفحه ورود: پیام حالت نمایشی، بدون فرم ورود و بدون نشست", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.locator('[data-testid="demo-login-notice"]')).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "حالت نمایشی — ورود غیرفعال است" })).toBeVisible();
    await expect(page.locator("#identifier")).toHaveCount(0);
    await expect(page.locator("#password")).toHaveCount(0);
    await expect(page.locator("form")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "ورود به پنل" })).toHaveCount(0);

    const cookies = await page.context().cookies();
    expect(cookies.some((c) => c.name.includes("session-token"))).toBe(false);

    await page.getByRole("link", { name: "مشاهده پنل نمایشی" }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(page.locator('[data-testid="demo-readonly-banner"]')).toBeVisible();
  });

  test("داشبورد بدون ورود باز می‌شود، بنر و آمار نمونه دارد و کنترل نوشتنی ندارد", async ({ page }) => {
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(page.locator('[data-testid="demo-readonly-banner"]')).toBeVisible();
    await expect(page.locator('[data-testid="demo-unavailable"]')).toHaveCount(0);
    await expect(page.getByText("فقط‌خواندنی (Demo)", { exact: true })).toBeVisible();

    // ورودی اعلان‌ها، منوی حساب و خروج در حالت نمایشی وجود ندارند.
    await expect(page.locator('[data-testid="notification-bell"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: /منوی حساب/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "خروج از حساب" })).toHaveCount(0);
    await expect(page.locator("form")).toHaveCount(0);

    // دکمه/میانبر ایجاد محتوا حذف شده است.
    await expect(page.getByRole("link", { name: "خبر جدید" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "ایجاد خبر جدید" })).toHaveCount(0);

    const cards = [
      { href: "/admin/news", label: "کل اخبار", value: "۶" },
      { href: "/admin/news?status=PUBLISHED", label: "منتشرشده", value: "۵" },
      { href: "/admin/news?status=DRAFT", label: "پیش‌نویس", value: "۱" },
      { href: "/admin/logs", label: "فعالیت‌های ۷ روز اخیر", value: "۶" },
    ];
    for (const c of cards) {
      const card = page.locator(`a[href="${c.href}"]`).filter({ hasText: c.label }).first();
      await expect(card, c.label).toBeVisible();
      await expect(card, c.label).toContainText(c.value);
    }

    const recent = page.locator('section[aria-labelledby="recent"]');
    await expect(recent.locator("li")).toHaveCount(6);
    await expect(recent).toContainText("تأیید و انتشار خبر");
    await expect(recent).toContainText("demo");

    await expect(page.getByRole("link", { name: "اخبار عمومی" })).toHaveAttribute("href", "/news");
    await expect(page.getByRole("link", { name: "اطلاعیه‌های عمومی" })).toHaveAttribute("href", "/announcements");
    await expect(page.getByRole("link", { name: "رویدادهای عمومی" })).toHaveAttribute("href", "/events");
  });

  test("QA پنل نمایشی: main و لینک پرش با کیبورد در دسترس‌اند", async ({ page }) => {
    await page.goto("/admin/dashboard");
    await expect(page.locator("main#admin-main")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "رفتن به محتوای اصلی" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#admin-main$/);
  });

  test("همه بخش‌های غیر داشبورد پیام یکنواخت فقط‌خواندنی نشان می‌دهند و فرم ندارند", async ({ page }) => {
    const routes: Array<[string, string]> = [
      ["/admin/news", "مدیریت اخبار"],
      ["/admin/news/new", "خبر جدید"],
      ["/admin/news/demo-news-1", "ویرایش خبر"],
      ["/admin/announcements", "اطلاعیه‌ها"],
      ["/admin/announcements/new", "اطلاعیه جدید"],
      ["/admin/announcements/demo-announcement-1", "ویرایش اطلاعیه"],
      ["/admin/events", "رویدادها"],
      ["/admin/events/new", "رویداد جدید"],
      ["/admin/events/demo-event-1", "ویرایش رویداد"],
      ["/admin/categories", "دسته‌های آموزشی"],
      ["/admin/categories/new", "حوزه آموزشی جدید"],
      ["/admin/categories/demo-cat-ict", "ویرایش حوزه آموزشی"],
      ["/admin/quick-links", "لینک‌های سریع"],
      ["/admin/quick-links/new", "لینک سریع جدید"],
      ["/admin/quick-links/demo-link-1", "ویرایش لینک سریع"],
      ["/admin/media", "کتابخانه رسانه"],
      ["/admin/appearance", "نمای سایت"],
      ["/admin/users", "کاربران و نقش‌ها"],
      ["/admin/users/new", "کاربر جدید"],
      ["/admin/users/demo-admin", "ویرایش کاربر"],
      ["/admin/notifications", "اعلان‌ها"],
      ["/admin/logs", "گزارش فعالیت‌ها"],
      ["/admin/profile", "پروفایل من"],
    ];

    for (const [path, title] of routes) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      await expect(page.locator('[data-testid="demo-unavailable"]'), path).toBeVisible();
      await expect(page.locator('[data-testid="demo-readonly-banner"]'), path).toBeVisible();
      await expect(page.getByRole("heading", { level: 1, name: title }), path).toBeVisible();
      await expect(page.locator("form"), path).toHaveCount(0);
      await expect(page.locator('input[type="file"]'), path).toHaveCount(0);
    }
  });

  test("مسیر ریشه پنل به داشبورد می‌رود و تنظیمات پیام «به‌زودی» دارد", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(page.locator('[data-testid="demo-readonly-banner"]')).toBeVisible();

    const res = await page.goto("/admin/settings");
    expect(res?.status()).toBe(200);
    await expect(page.locator('[data-testid="demo-readonly-banner"]')).toBeVisible();
    await expect(page.getByText("این بخش هنوز فعال نشده است")).toBeVisible();
    await expect(page.locator("form")).toHaveCount(0);
  });

  test("ورود مستقیم از مسیر Auth.js در demo نشست ایجاد نمی‌کند", async ({ page }) => {
    await page.goto("/admin/login");
    const csrfRes = await page.request.get("/api/auth/csrf");
    expect(csrfRes.ok()).toBe(true);
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
    expect(csrfToken).toBeTruthy();

    const res = await page.request.post("/api/auth/callback/credentials", {
      form: { csrfToken, identifier: "demo", password: "demo", callbackUrl: "/admin/dashboard" },
      maxRedirects: 0,
    });
    expect([302, 401, 403]).toContain(res.status());

    const cookies = await page.context().cookies();
    expect(cookies.some((c) => c.name.includes("session-token"))).toBe(false);

    const sessionRes = await page.request.get("/api/auth/session");
    expect(sessionRes.ok()).toBe(true);
    const session = (await sessionRes.json()) as { user?: unknown } | null;
    expect(session?.user ?? null).toBeNull();
  });

  test("امنیت: رسانه محلی در demo سرو نمی‌شود و صفحه‌ها داده حساس/اعتبارنامه افشا نمی‌کنند", async ({ request }) => {
    const media = await request.get("/api/media/images/00000000-0000-0000-0000-000000000000.png");
    expect(media.status()).toBe(404);
    const traversal = await request.get("/api/media/..%2F..%2Fpackage.json");
    expect(traversal.status()).toBe(404);

    for (const path of ["/", "/news", "/admin/login", "/admin/dashboard"]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const html = await res.text();
      expect(html, path).not.toMatch(/mongodb(\+srv)?:\/\//i);
      expect(html, path).not.toContain("MONGODB_URI");
      expect(html, path).not.toContain("AUTH_SECRET");
      expect(html, path).not.toContain("$argon2");
      expect(html, path).not.toContain("passwordHash");
    }
  });
});
