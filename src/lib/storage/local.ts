import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { MediaMimeType } from "@/models/enums";
import { getDefaultStorageRoot, STORAGE_KEY_REGEX } from "./config";
import { MediaValidationError, sniffImageMime, validateMediaUpload } from "./validate";
import { assertNotDemoMode } from "../demo/guard";

export class StorageError extends Error {
  code: string;
  constructor(message: string, code = "STORAGE_ERROR") {
    super(message);
    this.name = "StorageError";
    this.code = code;
  }
}

export type StorageUploadInput = {
  bytes: Uint8Array;
  declaredMimeType?: string | null;
  originalName?: string;
};

export type StoredObject = {
  storageKey: string;
  url: string;
  originalName: string;
  mimeType: MediaMimeType;
  size: number;
};

export type StoredRead = {
  bytes: Buffer;
  mimeType: MediaMimeType;
};

export interface StorageAdapter {
  save(input: StorageUploadInput): Promise<StoredObject>;
  read(storageKey: string): Promise<StoredRead | null>;
  delete(storageKey: string): Promise<boolean>;
}

/** آداپتور ذخیره‌سازی محلی: فایل‌ها بیرون از public و در storage/uploads نگهداری می‌شوند. */
export class LocalStorageAdapter implements StorageAdapter {
  private readonly root: string;

  constructor(root?: string) {
    this.root = path.resolve(root ?? getDefaultStorageRoot());
  }

  getRoot(): string {
    return this.root;
  }

  /** مسیر امن فایل؛ هر گونه تلاش برای خروج از ریشه یا کلید غیرمجاز رد می‌شود. */
  resolvePath(storageKey: string): string {
    assertValidStorageKey(storageKey);
    const full = path.resolve(this.root, storageKey);
    const relative = path.relative(this.root, full);
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
      throw new StorageError("مسیر درخواستی خارج از محدوده ذخیره‌سازی است.", "STORAGE_PATH_TRAVERSAL");
    }
    return full;
  }

  async save(input: StorageUploadInput): Promise<StoredObject> {
    assertNotDemoMode();
    const validated = validateMediaUpload(input);
    const storageKey = `images/${randomUUID()}.${validated.extension}`;
    const fullPath = this.resolvePath(storageKey);
    await mkdir(path.dirname(fullPath), { recursive: true });
    // نام تصادفی + پرچم wx مانع بازنویسی فایل موجود می‌شود؛ پسوند از Magic Bytes تعیین شده است.
    await writeFile(fullPath, validated.bytes, { flag: "wx", mode: 0o600 });
    return {
      storageKey,
      url: `/api/media/${storageKey}`,
      originalName: validated.originalName,
      mimeType: validated.mimeType,
      size: validated.size,
    };
  }

  async read(storageKey: string): Promise<StoredRead | null> {
    let fullPath: string;
    try {
      fullPath = this.resolvePath(storageKey);
    } catch {
      return null;
    }
    let bytes: Buffer;
    try {
      bytes = await readFile(fullPath);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw err;
    }
    // هنگام سرویس‌دهی هم Magic Bytes دوباره بررسی می‌شود تا فایل مشکوک با Content-Type دلخواه سرو نشود.
    const mimeType = sniffImageMime(bytes);
    if (!mimeType) return null;
    return { bytes, mimeType };
  }

  async delete(storageKey: string): Promise<boolean> {
    assertNotDemoMode();
    const fullPath = this.resolvePath(storageKey);
    try {
      await unlink(fullPath);
      return true;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return false;
      throw err;
    }
  }
}

export function assertValidStorageKey(storageKey: string): void {
  if (typeof storageKey !== "string" || storageKey.length > 160 || !STORAGE_KEY_REGEX.test(storageKey)) {
    throw new StorageError("کلید ذخیره‌سازی نامعتبر است.", "STORAGE_INVALID_KEY");
  }
}

export { MediaValidationError };
