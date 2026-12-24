import { expect, type Page } from "@playwright/test";
import mongoose from "mongoose";
import { LoginAttempt } from "../../src/models/LoginAttempt";

export const ADMIN = {
  username: process.env.ADMIN_USERNAME ?? "admin",
  email: process.env.ADMIN_EMAIL ?? "admin@example.com",
  password: process.env.ADMIN_PASSWORD ?? "",
};

const E2E_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/tvu_website_v2_e2e_test";

export async function withE2EDb<T>(fn: () => Promise<T>): Promise<T> {
  const dbName = decodeURIComponent(new URL(E2E_URI).pathname.replace(/^\/+/, ""));
  if (!/_test$/i.test(dbName)) throw new Error(`دیتابیس E2E باید به _test ختم شود؛ مقدار «${dbName}» رد شد.`);
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(E2E_URI, { bufferCommands: false, serverSelectionTimeoutMS: 5_000 });
  }
  return fn();
}

/** صفر کردن شمارنده تلاش‌های ورود (فقط در دیتابیس تست E2E) تا تست‌ها به هم گیر ندهند. */
export async function resetLoginAttempts() {
  await withE2EDb(async () => {
    await LoginAttempt.deleteMany({ $or: [{ _id: /^login:/ }, { _id: /^pwcheck:/ }] });
  });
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
