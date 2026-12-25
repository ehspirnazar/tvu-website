import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.DEMO_E2E_PORT ?? 3200);
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;

/**
 * آزمون‌های E2E حالت نمایشی (Demo) بدون هیچ اتصال پایگاه داده اجرا می‌شوند.
 * این فایل عمداً `.env` را بارگذاری نمی‌کند و `APP_MODE=demo` را برای build/start تحمیل می‌کند.
 * ساخت demo با `npm run test:e2e:demo` انجام می‌شود (بدون MONGODB_URI).
 */
export default defineConfig({
  testDir: "tests/e2e-demo",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${port}`,
    locale: "fa-IR",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], launchOptions: { executablePath, args: ["--no-sandbox"] } },
    },
  ],
  webServer: {
    command: `npx next start -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      APP_MODE: "demo",
      MONGODB_URI: "",
      AUTH_URL: `http://localhost:${port}`,
      NEXT_PUBLIC_SITE_URL: `http://localhost:${port}`,
    },
  },
});
