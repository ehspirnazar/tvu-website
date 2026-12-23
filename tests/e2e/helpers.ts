import { expect, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

export const ADMIN = {
  username: process.env.ADMIN_USERNAME ?? "admin",
  email: process.env.ADMIN_EMAIL ?? "admin@example.com",
  password: process.env.ADMIN_PASSWORD ?? "",
};

/** صفر کردن شمارنده تلاش‌های ورود تا تست‌ها به هم گیر ندهند. */
export async function resetLoginAttempts() {
  const prisma = new PrismaClient();
  try {
    await prisma.loginAttempt.deleteMany();
  } finally {
    await prisma.$disconnect();
  }
}

export async function login(page: Page, identifier = ADMIN.username, password = ADMIN.password) {
  await page.goto("/admin/login");
  await page.locator("#identifier").fill(identifier);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "ورود به پنل" }).click();
}

export async function loginAsAdmin(page: Page) {
  await login(page);
  await expect(page).toHaveURL(/\/admin\/dashboard/);
}
