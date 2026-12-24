import { loadEnvConfig } from "@next/env";
import { defineConfig, devices } from "@playwright/test";

loadEnvConfig(process.cwd(), false, { info: () => {}, error: (...args: unknown[]) => console.error(...args) });

const port = Number(process.env.E2E_PORT ?? 3100);
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;

// آزمون‌های E2E هم روی دیتابیس مستقل با پسوند _test اجرا می‌شوند تا داده واقعی دست‌نخورده بماند.
const E2E_MONGO_URI = process.env.E2E_MONGODB_URI || "mongodb://127.0.0.1:27017/tvu_website_v2_e2e_test";
const e2eDbName = decodeURIComponent(new URL(E2E_MONGO_URI).pathname.replace(/^\/+/, ""));
if (!/_test$/i.test(e2eDbName)) throw new Error(`دیتابیس E2E باید به _test ختم شود؛ مقدار «${e2eDbName}» رد شد.`);
process.env.MONGODB_URI = E2E_MONGO_URI;
process.env.APP_MODE = "local";

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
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
    {
      name: "mobile",
      testMatch: /responsive\.spec\.ts/,
      use: { ...devices["Pixel 7"], launchOptions: { executablePath, args: ["--no-sandbox"] } },
    },
  ],
  webServer: {
    command: `npx next start -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
    // AUTH_URL باید با پورت تست هم‌خوان باشد تا ریدایرکت‌های signOut به همین سرور بروند.
    env: {
      AUTH_URL: `http://localhost:${port}`,
      NEXT_PUBLIC_SITE_URL: `http://localhost:${port}`,
      MONGODB_URI: E2E_MONGO_URI,
      APP_MODE: "local",
    },
  },
});
