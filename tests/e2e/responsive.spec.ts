import { expect, test } from "@playwright/test";
import { loginAsAdmin, resetLoginAttempts } from "./helpers";

const sizes = [
  { name: "موبایل کوچک", width: 360, height: 740 },
  { name: "موبایل", width: 390, height: 844 },
  { name: "تبلت", width: 768, height: 1024 },
  { name: "لپ‌تاپ", width: 1366, height: 768 },
  { name: "دسکتاپ بزرگ", width: 1920, height: 1080 },
];
const pages = ["/", "/news", "/fields/ict", "/admin/login"];

for (const s of sizes) {
  test(`بدون اسکرول افقی — ${s.name} (${s.width}px)`, async ({ page }) => {
    await page.setViewportSize({ width: s.width, height: s.height });
    for (const path of pages) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} در ${s.width}px اسکرول افقی دارد`).toBeLessThanOrEqual(0);
    }
  });
}

test("منوی موبایل باز می‌شود، لینک‌ها کار می‌کنند و با Esc بسته می‌شود", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "منوی اصلی" })).toBeHidden();
  await page.getByRole("button", { name: "باز کردن منو" }).click();
  const dialog = page.getByRole("dialog", { name: "منوی اصلی" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "باز کردن منو" }).click();
  await dialog.getByRole("link", { name: "اخبار و اطلاعیه‌ها" }).click();
  await expect(page).toHaveURL(/\/news$/);
  await expect(page.getByRole("dialog", { name: "منوی اصلی" })).toBeHidden();
});

test("پنل مدیریت در موبایل: بدون اسکرول افقی و منوی کشویی کار می‌کند", async ({ page }) => {
  await resetLoginAttempts();
  await page.setViewportSize({ width: 390, height: 844 });
  await loginAsAdmin(page);
  for (const path of ["/admin/dashboard", "/admin/news", "/admin/news/new", "/admin/logs", "/admin/profile"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${path} اسکرول افقی دارد`).toBeLessThanOrEqual(0);
  }
  await page.getByRole("button", { name: "باز کردن منو" }).click();
  await page.getByRole("dialog", { name: "منوی پنل" }).getByRole("link", { name: "گزارش فعالیت‌ها" }).click();
  await expect(page).toHaveURL(/\/admin\/logs/);
});
