import { expect, test } from "@playwright/test";

test.describe("وب‌سایت عمومی", () => {
  test("صفحه اصلی: هدر، چهار بخش اصلی و فوتر", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("مهارت‌آموزی");
    await expect(page.getByRole("heading", { name: "اخبار و اطلاعیه‌ها", level: 2 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "حوزه‌های آموزشی و مهارتی" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "خدمات و دسترسی سریع" })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
  });

  test("اخبار صفحه اصلی از دیتابیس می‌آید و به جزئیات می‌رود", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("#news");
    await expect(section.locator("article").first()).toBeVisible();
    const link = section.locator("article h3 a").first();
    const title = (await link.textContent())!.trim();
    await link.click();
    await expect(page).toHaveURL(/\/news\/.+/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.getByRole("navigation", { name: "مسیر صفحه" })).toBeVisible();
    await page.getByRole("link", { name: "بازگشت به فهرست اخبار" }).click();
    await expect(page).toHaveURL(/\/news$/);
  });

  test("جست‌وجو و فیلتر دسته در فهرست اخبار", async ({ page }) => {
    await page.goto("/news");
    await page.locator("#news-q").fill("ایمنی");
    await page.locator("main").getByRole("button", { name: "جست‌وجو" }).click();
    await expect(page).toHaveURL(/q=/);
    await expect(page.locator("main article")).not.toHaveCount(0);
    await page.locator("#news-q").fill("zzzz-nothing-here");
    await page.locator("main").getByRole("button", { name: "جست‌وجو" }).click();
    await expect(page.getByText("نتیجه‌ای پیدا نشد")).toBeVisible();
  });

  test("خبر ناموجود: صفحه ۴۰۴", async ({ page }) => {
    const res = await page.goto("/news/this-does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /پیدا نشد/ })).toBeVisible();
  });

  test("صفحه حوزه آموزشی و لینک‌های خدمات واقعی هستند", async ({ page }) => {
    await page.goto("/fields/ict");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("فناوری اطلاعات");
    await page.goto("/");
    const links = page.locator("#services a[href^='https://']");
    await expect(links).toHaveCount(6);
    for (const a of await links.all()) {
      await expect(a).toHaveAttribute("rel", /noopener/);
      await expect(a).toHaveAttribute("target", "_blank");
    }
  });

  test("Dark Mode: تغییر دستی، ذخیره و بازیابی بعد از بارگذاری مجدد", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await page.getByRole("button", { name: /تغییر حالت نمایش/ }).first().click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe("rgb(7, 19, 27)");
  });

  test("Dark Mode: بدون انتخاب کاربر از سیستم‌عامل پیروی می‌کند", async ({ browser }) => {
    const ctx = await browser.newContext({ colorScheme: "dark" });
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await ctx.close();
  });
});
