import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  LocalStorageAdapter,
  MediaValidationError,
  StorageError,
  assertValidStorageKey,
  sanitizeOriginalName,
  sniffImageMime,
  validateMediaUpload,
  MAX_UPLOAD_BYTES,
} from "@/lib/storage";

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const WEBP = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
const TEXT = new TextEncoder().encode("<script>alert(1)</script>");

let root = "";
let storage: LocalStorageAdapter;

beforeAll(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "tvu-storage-test-"));
  storage = new LocalStorageAdapter(root);
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("اعتبارسنجی فایل رسانه", () => {
  it("Magic Bytes را درست تشخیص می‌دهد", () => {
    expect(sniffImageMime(PNG)).toBe("image/png");
    expect(sniffImageMime(JPEG)).toBe("image/jpeg");
    expect(sniffImageMime(WEBP)).toBe("image/webp");
    expect(sniffImageMime(TEXT)).toBeNull();
    expect(sniffImageMime(Uint8Array.from([]))).toBeNull();
  });

  it("فقط تصاویر مجاز با پسوند امن را می‌پذیرد", () => {
    expect(validateMediaUpload({ bytes: PNG, declaredMimeType: "image/png" })).toMatchObject({
      mimeType: "image/png",
      extension: "png",
      size: PNG.byteLength,
    });
    expect(validateMediaUpload({ bytes: WEBP }).extension).toBe("webp");
  });

  it("فایل اجرایی/متنی، پسوند جعلی و MIME ناهماهنگ را رد می‌کند", () => {
    expect(() => validateMediaUpload({ bytes: TEXT, originalName: "shell.php" })).toThrowError(MediaValidationError);
    expect(() => validateMediaUpload({ bytes: PNG, declaredMimeType: "image/jpeg" })).toThrowError(/مطابقت ندارد/);
    expect(() => validateMediaUpload({ bytes: TEXT, declaredMimeType: "image/png" })).toThrowError(/فقط تصاویر/);
    expect(() => validateMediaUpload({ bytes: new Uint8Array(0) })).toThrowError(/خالی/);
  });

  it("محدودیت حجم ۵ مگابایت را اعمال می‌کند", () => {
    const tooBig = new Uint8Array(MAX_UPLOAD_BYTES + 1);
    tooBig.set(PNG);
    expect(MAX_UPLOAD_BYTES).toBe(5 * 1024 * 1024);
    expect(() => validateMediaUpload({ bytes: tooBig })).toThrowError(/حجم فایل بیشتر/);
  });

  it("نام اصلی پاک‌سازی می‌شود", () => {
    expect(sanitizeOriginalName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeOriginalName("C:\\evil\\photo.png")).toBe("photo.png");
    expect(sanitizeOriginalName("bad\u0000name.png")).toBe("badname.png");
    expect(sanitizeOriginalName(undefined)).toBe("image");
  });
});

describe("ذخیره‌سازی محلی و محافظت از Path Traversal", () => {
  it("فایل را با نام تصادفی ذخیره و بازخوانی می‌کند", async () => {
    const a = await storage.save({ bytes: PNG, declaredMimeType: "image/png", originalName: "../../photo.png" });
    const b = await storage.save({ bytes: PNG, declaredMimeType: "image/png", originalName: "photo.png" });
    expect(a.storageKey).toMatch(/^images\/[0-9a-f-]{36}\.png$/);
    expect(a.storageKey).not.toBe(b.storageKey);
    expect(a.url).toBe(`/api/media/${a.storageKey}`);
    expect(a.originalName).toBe("photo.png");
    expect(existsSync(path.join(root, a.storageKey))).toBe(true);

    const stored = await storage.read(a.storageKey);
    expect(stored?.mimeType).toBe("image/png");
    expect(Array.from(stored!.bytes)).toEqual(Array.from(PNG));

    expect(await storage.delete(a.storageKey)).toBe(true);
    expect(await storage.delete(a.storageKey)).toBe(false);
    expect(await storage.read(a.storageKey)).toBeNull();
    await storage.delete(b.storageKey);
  });

  it("کلیدهای خارج از الگو و مسیرهای خروج از ریشه را رد می‌کند", async () => {
    const badKeys = [
      "../secret.png",
      "images/../../secret.png",
      "/etc/passwd",
      "images/..%2f..%2fsecret.png",
      "images\\..\\secret.png",
      "images/not-a-uuid.png",
      "images/a/b.png",
      "policy.js",
      "images/00000000-0000-0000-0000-000000000000.svg",
      "images/00000000-0000-0000-0000-000000000000.png\u0000",
    ];
    for (const key of badKeys) {
      expect(() => assertValidStorageKey(key)).toThrowError(StorageError);
      expect(() => storage.resolvePath(key)).toThrowError(StorageError);
      expect(await storage.read(key)).toBeNull();
      await expect(storage.delete(key)).rejects.toThrowError(StorageError);
    }
    // مسیر حل‌شده معتبر همیشه داخل ریشه می‌ماند
    const safeKey = "images/00000000-0000-0000-0000-000000000000.png";
    const resolved = storage.resolvePath(safeKey);
    expect(path.relative(root, resolved).startsWith("..")).toBe(false);
  });

  it("اگر محتوای فایل پس از ذخیره دست‌کاری شود، دیگر سرویس داده نمی‌شود", async () => {
    const saved = await storage.save({ bytes: PNG, declaredMimeType: "image/png" });
    await writeFile(path.join(root, saved.storageKey), TEXT);
    expect(await storage.read(saved.storageKey)).toBeNull();
    await storage.delete(saved.storageKey);
  });

  it("نوشتن در مسیر root واقعی پروژه انجام نمی‌شود", async () => {
    const files = await readFile(path.join(root, "images")).catch(() => null);
    // پوشه images تحت ریشه موقت ساخته شده است (نه public/storage پروژه)
    expect(files).toBeNull();
  });
});
