// ساخت خروجی demo بدون MONGODB_URI و سپس اجرای آزمون‌های Playwright حالت نمایشی.
// اجرا: npm run test:e2e:demo
// توجه: این اسکریپت پوشه .next را با خروجی demo بازنویسی می‌کند؛ برای E2E محلی بعدی `npm run build` را دوباره اجرا کنید.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
const playwrightBin = path.join(root, "node_modules", "@playwright", "test", "cli.js");

const env = { ...process.env, APP_MODE: "demo" };
delete env.MONGODB_URI;

function run(label, args) {
  console.log(`\n[test:e2e:demo] ${label}`);
  const result = spawnSync(process.execPath, args, { cwd: root, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("Building in demo mode (no MONGODB_URI)...", [nextBin, "build"]);
run("Running demo Playwright tests...", [playwrightBin, "test", "--config", "playwright.demo.config.ts"]);
