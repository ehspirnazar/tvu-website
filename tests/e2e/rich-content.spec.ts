import { expect, test } from "@playwright/test";
import type { Types } from "mongoose";
import { AdminUser, Announcement, Event, News } from "../../src/models";
import { loginAsAdmin, resetLoginAttempts, withE2EDb } from "./helpers";

test.beforeEach(async () => {
  await resetLoginAttempts();
});

test.describe("محتوای غنی و صفحات عمومی اطلاعیه‌ها و رویدادها", () => {
  test("ویرایشگر غنی: قالب‌بندی، پیوند و پاک‌سازی XSS در ذخیره و نمایش", async ({ page }) => {
    test.setTimeout(90_000);
    await loginAsAdmin(page);
    const stamp = Date.now();
    const title = `خبر غنی ${stamp}`;
    const lead = "متن آغازین خبر برای آزمون ویرایشگر غنی.";
    const heading = "بخش اصلی خبر";
    const closing = "برای اطلاعات بیشتر ";
    // بدون فاصله تا نشان پیوند (inclusive: false) با فاصله قطع نشود
    const linkText = "پیوندنمونه";
    const badLink = "javascript:alert(1)";
    const goodLink = `https://example.com/tvu?t=${stamp}`;

    await page.goto("/admin/news/new");
    await page.waitForLoadState("networkidle");
    await page.locator("#title").fill(title);
    await expect(page.locator("#slug")).not.toHaveValue("");
    await page.locator("#excerpt").fill("خلاصه آزمایشی خبر غنی برای بررسی ویرایشگر متن و ذخیره‌سازی.");
    await page.locator("#categoryId").selectOption({ label: "اطلاعیه" });

    // ساخت محتوا با نوار ابزار ویرایشگر: پاراگراف، زیرعنوان، فهرست، پررنگ و پیوند
    const editor = page.locator("#content");
    await editor.click();
    await page.keyboard.type(lead);
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "زیرعنوان (سطح دو)" }).click();
    await page.keyboard.type(heading);
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "فهرست نشانه‌دار" }).click();
    await page.keyboard.type("مورد نخست");
    await page.keyboard.press("Enter");
    await page.keyboard.type("مورد دوم");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await page.keyboard.type(closing);
    await page.getByRole("button", { name: "پررنگ" }).click();
    await page.keyboard.type("متن پررنگ");
    await page.getByRole("button", { name: "پررنگ" }).click();
    await page.keyboard.type(" و ");

    // نشانی ناامن در سمت کلاینت رد می‌شود
    await page.getByRole("button", { name: "افزودن پیوند" }).click();
    await page.locator("#content-link").fill(badLink);
    await page.getByRole("button", { name: "درج پیوند" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "نشانی پیوند باید" })).toBeVisible();
    await page.locator("#content-link").fill(goodLink);
    await page.getByRole("button", { name: "درج پیوند" }).click();
    await expect(page.locator("#content-link")).toHaveCount(0);
    await page.keyboard.type(linkText);

    await page.getByRole("button", { name: "ایجاد خبر" }).click();
    await expect(page).toHaveURL(/\/admin\/news$/);

    // محتوای ذخیره‌شده در سرور: HTML پاک‌سازی‌شده، متن ساده و قالب html
    const saved = await withE2EDb(async () =>
      News.findOne({ title }).select("slug content contentText contentFormat").lean<{
        slug: string;
        content: string;
        contentText: string;
        contentFormat: string;
      } | null>(),
    );
    expect(saved, "خبر ذخیره‌شده پیدا نشد").toBeTruthy();
    expect(saved!.contentFormat).toBe("html");
    expect(saved!.content).toContain(`<h2>${heading}</h2>`);
    expect(saved!.content).toContain("<strong>متن پررنگ</strong>");
    expect(saved!.content).toContain("<ul>");
    expect(saved!.content).toContain("<li><p>مورد نخست</p></li>");
    expect(saved!.content).toContain(`href="${goodLink}"`);
    expect(saved!.content).toContain('target="_blank"');
    expect(saved!.content).toContain('rel="noopener noreferrer nofollow"');
    expect(saved!.content).not.toContain("javascript:");
    expect(saved!.contentText).not.toContain("<");
    expect(saved!.contentText).toContain(heading);
    expect(saved!.contentText).toContain("مورد نخست");
    const slug = saved!.slug;

    // انتشار از پنل و نمایش عمومی
    await page.goto("/admin/news");
    await page.getByRole("link", { name: title }).click();
    await page.waitForLoadState("networkidle");
    await page.locator("#status").selectOption("PUBLISHED");
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/news$/);

    await page.goto(`/news/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    const rich = page.locator(".rich-content");
    await expect(rich.getByRole("heading", { name: heading, level: 2 })).toBeVisible();
    await expect(rich.locator("strong").filter({ hasText: "متن پررنگ" })).toBeVisible();
    await expect(rich.getByRole("listitem").filter({ hasText: "مورد نخست" })).toBeVisible();
    const publicLink = rich.getByRole("link", { name: linkText });
    await expect(publicLink).toHaveAttribute("href", goodLink);
    await expect(publicLink).toHaveAttribute("target", "_blank");
    await expect(publicLink).toHaveAttribute("rel", /noopener/);

    // دفاع در عمق: HTML آلوده‌ای که مستقیم در دیتابیس قرار گرفته باشد در رندر پاک می‌شود
    const xssPayload =
      '<p onclick="window.__xss=1">متن امن <a href="javascript:alert(1)">پیوند ناامن</a></p>' +
      "<script>window.__xss=2</script><img src=\"x\" onerror=\"window.__xss=3\"><iframe src=\"https://evil.example\"></iframe>";
    await withE2EDb(async () => {
      await News.updateOne({ slug }, { $set: { content: xssPayload, contentText: "متن امن پیوند ناامن" } });
    });
    await page.goto(`/news/${slug}`);
    await expect(rich).toContainText("متن امن");
    await expect(rich.locator("script, img, iframe")).toHaveCount(0);
    await expect(rich.locator("[onclick], [onerror]")).toHaveCount(0);
    await expect(rich.locator('a[href^="javascript"]')).toHaveCount(0);
    const executed = await page.evaluate(() => (window as unknown as { __xss?: number }).__xss ?? 0);
    expect(executed).toBe(0);
    expect(await rich.innerHTML()).not.toMatch(/javascript:|onclick|onerror|<script|<iframe/i);
  });

  test("صفحات عمومی اطلاعیه‌ها و رویدادها: انتشار، انقضا و پیش‌نویس", async ({ page }) => {
    test.setTimeout(90_000);
    const stamp = Date.now();
    const now = Date.now();
    const publishedAt = new Date(now - 2 * 3600_000);
    const future = new Date(now + 2 * 24 * 3600_000);
    const past = new Date(now - 3600_000);

    const visibleAnn = { title: `اطلاعیه فعال ${stamp}`, slug: `e2e-ann-visible-${stamp}` };
    const expiredAnn = { title: `اطلاعیه منقضی ${stamp}`, slug: `e2e-ann-expired-${stamp}` };
    const draftAnn = { title: `اطلاعیه پیش‌نویس ${stamp}`, slug: `e2e-ann-draft-${stamp}` };
    const visibleEvent = { title: `رویداد عمومی ${stamp}`, slug: `e2e-event-visible-${stamp}` };
    const draftEvent = { title: `رویداد پیش‌نویس ${stamp}`, slug: `e2e-event-draft-${stamp}` };

    const annRich =
      "<h2>شرایط ثبت‌نام</h2><p>" +
      "متن اطلاعیه آزمایشی برای بررسی نمایش عمومی محتوای غنی و پاک‌سازی امن. ".repeat(2) +
      "</p><ul><li>مهلت: پایان هفته</li></ul>";
    const eventRich =
      "<h2>برنامه رویداد</h2><p>" +
      "متن رویداد آزمایشی برای بررسی نمایش عمومی محتوای غنی و جزئیات برگزاری. ".repeat(2) +
      "</p><ul><li>سخنرانی افتتاحیه</li></ul>";

    await withE2EDb(async () => {
      const admin = await AdminUser.findOne({ role: "SUPER_ADMIN" }).select("_id").lean<{ _id: Types.ObjectId } | null>();
      expect(admin).toBeTruthy();
      const base = { authorId: admin!._id, updatedById: admin!._id, deletedAt: null };
      await Announcement.create([
        {
          ...base,
          ...visibleAnn,
          summary: "خلاصه اطلاعیه فعال آزمایشی برای بررسی فهرست عمومی.",
          content: annRich,
          contentText: "شرایط ثبت‌نام متن اطلاعیه آزمایشی مهلت پایان هفته",
          contentFormat: "html",
          priority: "important",
          isPinned: false,
          status: "PUBLISHED",
          publishedAt,
          expiresAt: future,
        },
        {
          ...base,
          ...expiredAnn,
          summary: "خلاصه اطلاعیه منقضی آزمایشی.",
          content: "<p>این اطلاعیه منقضی شده است و نباید در سایت عمومی دیده شود.</p>",
          contentText: "این اطلاعیه منقضی شده است و نباید در سایت عمومی دیده شود.",
          contentFormat: "html",
          priority: "normal",
          isPinned: false,
          status: "PUBLISHED",
          publishedAt,
          expiresAt: past,
        },
        {
          ...base,
          ...draftAnn,
          summary: "خلاصه اطلاعیه پیش‌نویس آزمایشی.",
          content: "<p>این اطلاعیه هنوز پیش‌نویس است و نباید در سایت عمومی دیده شود.</p>",
          contentText: "این اطلاعیه هنوز پیش‌نویس است و نباید در سایت عمومی دیده شود.",
          contentFormat: "html",
          priority: "normal",
          isPinned: false,
          status: "DRAFT",
          publishedAt: null,
          expiresAt: null,
        },
      ]);
      await Event.create([
        {
          ...base,
          ...visibleEvent,
          summary: "خلاصه رویداد عمومی آزمایشی برای بررسی فهرست رویدادها.",
          content: eventRich,
          contentText: "برنامه رویداد متن رویداد آزمایشی سخنرانی افتتاحیه",
          contentFormat: "html",
          startAt: future,
          endAt: new Date(future.getTime() + 2 * 3600_000),
          location: "تالار مرکزی",
          status: "PUBLISHED",
          publishedAt,
        },
        {
          ...base,
          ...draftEvent,
          summary: "خلاصه رویداد پیش‌نویس آزمایشی.",
          content: "<p>این رویداد هنوز پیش‌نویس است و نباید در سایت عمومی دیده شود.</p>",
          contentText: "این رویداد هنوز پیش‌نویس است و نباید در سایت عمومی دیده شود.",
          contentFormat: "html",
          startAt: future,
          endAt: null,
          location: null,
          status: "DRAFT",
          publishedAt: null,
        },
      ]);
    });

    // فهرست اطلاعیه‌ها (با جست‌وجوی یکتای همین آزمون تا انباشت داده‌های قبلی روی صفحه‌بندی اثر نگذارد):
    // فعال دیده می‌شود، منقضی و پیش‌نویس نه
    await page.goto(`/announcements?q=${stamp}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("اطلاعیه‌ها");
    await expect(page.getByRole("link", { name: visibleAnn.title }).first()).toBeVisible();
    await expect(page.getByText(expiredAnn.title)).toHaveCount(0);
    await expect(page.getByText(draftAnn.title)).toHaveCount(0);

    // جزئیات اطلاعیه فعال با محتوای غنی و تاریخ انقضا
    await page.goto(`/announcements/${visibleAnn.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(visibleAnn.title);
    await expect(page.getByText("معتبر تا").first()).toBeVisible();
    await expect(page.locator(".rich-content h2")).toHaveText("شرایط ثبت‌نام");
    await expect(page.locator(".rich-content li").filter({ hasText: "مهلت" })).toBeVisible();

    // جزئیات اطلاعیه منقضی و پیش‌نویس ۴۰۴ است
    expect((await page.goto(`/announcements/${expiredAnn.slug}`))?.status()).toBe(404);
    expect((await page.goto(`/announcements/${draftAnn.slug}`))?.status()).toBe(404);

    // فهرست رویدادها (با جست‌وجوی یکتا) و جزئیات رویداد منتشرشده
    await page.goto(`/events?q=${stamp}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("رویدادها");
    await expect(page.getByRole("link", { name: visibleEvent.title }).first()).toBeVisible();
    await expect(page.getByText(draftEvent.title)).toHaveCount(0);

    await page.goto(`/events/${visibleEvent.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(visibleEvent.title);
    await expect(page.getByText("تالار مرکزی").first()).toBeVisible();
    await expect(page.locator(".rich-content h2")).toHaveText("برنامه رویداد");
    await expect(page.locator(".rich-content li").filter({ hasText: "سخنرانی افتتاحیه" })).toBeVisible();
    expect((await page.goto(`/events/${draftEvent.slug}`))?.status()).toBe(404);
  });
});
