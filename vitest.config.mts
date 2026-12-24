import { defineConfig } from "vitest/config";
import path from "node:path";

const testMongoUri = process.env.MONGODB_TEST_URI || "mongodb://127.0.0.1:27017/tvu_website_v2_test";
let testDbName = "";
try {
  testDbName = decodeURIComponent(new URL(testMongoUri).pathname.replace(/^\/+/, ""));
} catch {
  throw new Error("MONGODB_TEST_URI نامعتبر است.");
}
if (!/_test$/i.test(testDbName)) {
  throw new Error(`دیتابیس تست باید به _test ختم شود؛ مقدار «${testDbName}» رد شد.`);
}

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "server-only": path.resolve(import.meta.dirname, "tests/stubs/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    // همه آزمون‌ها فقط روی دیتابیس تست مستقل اجرا می‌شوند؛ هرگز MONGODB_URI واقعی را به ارث نمی‌برند.
    env: {
      APP_MODE: "local",
      MONGODB_URI: testMongoUri,
    },
  },
});
