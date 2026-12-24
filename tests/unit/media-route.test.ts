import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { StorageAdapter } from "@/lib/storage";

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const TEXT = new TextEncoder().encode("<script>alert(1)</script>");

let root = "";
let savedKey = "";
let storage: StorageAdapter;
let GET: (request: Request, ctx: { params: Promise<{ key: string[] }> }) => Promise<Response>;
let previousDir: string | undefined;

const call = (key: string[]) => GET(new Request("http://localhost/api/media/x"), { params: Promise.resolve({ key }) });

beforeAll(async () => {
  previousDir = process.env.MEDIA_STORAGE_DIR;
  root = await mkdtemp(path.join(os.tmpdir(), "tvu-media-route-"));
  process.env.MEDIA_STORAGE_DIR = root;
  const storageModule = await import("@/lib/storage");
  storage = storageModule.getStorageAdapter();
  const saved = await storage.save({ bytes: PNG, declaredMimeType: "image/png", originalName: "x.png" });
  savedKey = saved.storageKey;
  const route = await import("@/app/api/media/[...key]/route");
  GET = route.GET;
});

afterAll(async () => {
  if (previousDir === undefined) delete process.env.MEDIA_STORAGE_DIR;
  else process.env.MEDIA_STORAGE_DIR = previousDir;
  await rm(root, { recursive: true, force: true });
});

describe("Route Handler سرویس‌دهی امن رسانه", () => {
  it("فایل معتبر را با Content-Type واقعی و هدرهای امن برمی‌گرداند", async () => {
    const parts = savedKey.split("/");
    const res = await call(parts);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Content-Security-Policy")).toBe("default-src 'none'; sandbox");
    expect(res.headers.get("Cross-Origin-Resource-Policy")).toBe("same-origin");
    expect(res.headers.get("Cache-Control")).toContain("immutable");
    const body = new Uint8Array(await res.arrayBuffer());
    expect(Array.from(body)).toEqual(Array.from(PNG));
  });

  it("کلید ناموجود و مسیرهای نامعتبر/خروج از ریشه را ۴۰۴ می‌دهد", async () => {
    const bad: string[][] = [
      ["..", "secret.png"],
      ["images", "..", "secret.png"],
      ["images", "..%2f..%2fsecret.png"],
      ["images", "00000000-0000-0000-0000-000000000000.svg"],
      ["images", "00000000-0000-0000-0000-000000000000.png"],
      [savedKey],
      ["images"],
      [],
    ];
    for (const key of bad) {
      const res = await call(key);
      expect(res.status, key.join("/")).toBe(404);
      expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    }
  });

  it("فایلی که پس از ذخیره محتوایش دست‌کاری شده دیگر سرو نمی‌شود", async () => {
    const saved = await storage.save({ bytes: PNG, declaredMimeType: "image/png" });
    const full = path.join(root, saved.storageKey);
    await writeFile(full, TEXT);
    const res = await call(saved.storageKey.split("/"));
    expect(res.status).toBe(404);
  });
});
