/**
 * همگام‌سازی Schema با MongoDB.
 * Prisma Migrate برای MongoDB پشتیبانی نمی‌شود؛ این اسکریپت `prisma db push` را با کاربر Migrator
 * (MONGODB_MIGRATOR_URL) اجرا می‌کند تا برنامه در زمان اجرا مجبور به داشتن دسترسی ساخت Index نباشد.
 */
import "dotenv/config";
import path from "node:path";
import { spawnSync } from "node:child_process";

const url = process.env.MONGODB_MIGRATOR_URL || process.env.DATABASE_URL;
if (!url) {
  console.error("✖ MONGODB_MIGRATOR_URL یا DATABASE_URL تنظیم نشده است.");
  process.exit(1);
}
if (!/^mongodb(\+srv)?:\/\//.test(url)) {
  console.error("✖ نشانی دیتابیس باید با mongodb:// یا mongodb+srv:// شروع شود.");
  process.exit(1);
}

const prismaCli = path.resolve("node_modules", "prisma", "build", "index.js");
const result = spawnSync(process.execPath, [prismaCli, "db", "push", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: url },
});

process.exit(result.status ?? 1);
