import { describe, expect, it } from "vitest";
import { readImageDimensions } from "@/lib/media/image-dimensions";
import { formatBytes, MAX_MEDIA_BYTES, MEDIA_ACCEPT, MEDIA_MIME_LABELS, middleTruncateFilename } from "@/lib/utils/media";

function png(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes.set([0x00, 0x00, 0x00, 0x0d], 8);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return bytes;
}

function jpeg(width: number, height: number): Uint8Array {
  return Uint8Array.from([
    0xff, 0xd8,
    0xff, 0xc0,
    0x00, 0x11,
    0x08,
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
  ]);
}

function webpVp8x(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(30);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0);
  bytes.set([0x57, 0x45, 0x42, 0x50], 8);
  bytes.set([0x56, 0x50, 0x38, 0x58], 12);
  const w = width - 1;
  const h = height - 1;
  bytes[24] = w & 0xff;
  bytes[25] = (w >> 8) & 0xff;
  bytes[26] = (w >> 16) & 0xff;
  bytes[27] = h & 0xff;
  bytes[28] = (h >> 8) & 0xff;
  bytes[29] = (h >> 16) & 0xff;
  return bytes;
}

describe("کمکی‌های کتابخانه رسانه", () => {
  it("حجم فایل را با واحد و ارقام فارسی نمایش می‌دهد", () => {
    expect(formatBytes(0)).toBe("۰ بایت");
    expect(formatBytes(1023)).toBe("۱۰۲۳ بایت");
    expect(formatBytes(1024)).toBe("۱ کیلوبایت");
    expect(formatBytes(1536)).toBe("۱٫۵ کیلوبایت");
    expect(formatBytes(MAX_MEDIA_BYTES)).toBe("۵ مگابایت");
    expect(formatBytes(-1)).toBe("—");
    expect(formatBytes(Number.NaN)).toBe("—");
  });

  it("نام فایل بلند را از میانه کوتاه می‌کند و پسوند را حفظ می‌کند", () => {
    expect(middleTruncateFilename("photo.png")).toBe("photo.png");
    const long = "very-long-university-news-photograph-name-for-homepage.png";
    const short = middleTruncateFilename(long, 30);
    expect(short.length).toBeLessThanOrEqual(30);
    expect(short.endsWith(".png")).toBe(true);
    expect(short).toContain("…");
    expect(short.startsWith("very-l")).toBe(true);
    expect(middleTruncateFilename("abcdefghijkl", 4)).toBe("abcd");
  });

  it("برچسب‌ها و ثابت‌های مشترک رسانه درست هستند", () => {
    expect(MEDIA_MIME_LABELS).toEqual({
      "image/jpeg": "JPEG",
      "image/png": "PNG",
      "image/webp": "WebP",
    });
    expect(MEDIA_ACCEPT).toBe("image/jpeg,image/png,image/webp");
    expect(MAX_MEDIA_BYTES).toBe(5 * 1024 * 1024);
  });
});

describe("خواندن ابعاد تصویر از هدر فایل", () => {
  it("ابعاد PNG را می‌خواند", () => {
    expect(readImageDimensions(png(320, 200), "image/png")).toEqual({ width: 320, height: 200 });
  });

  it("ابعاد JPEG را از نشانگر SOF می‌خواند", () => {
    expect(readImageDimensions(jpeg(640, 480), "image/jpeg")).toEqual({ width: 640, height: 480 });
  });

  it("ابعاد WebP از نوع VP8X را می‌خواند", () => {
    expect(readImageDimensions(webpVp8x(800, 600), "image/webp")).toEqual({ width: 800, height: 600 });
  });

  it("فایل ناقص یا نامعتبر را null برمی‌گرداند", () => {
    expect(readImageDimensions(new Uint8Array(4), "image/png")).toBeNull();
    expect(readImageDimensions(png(0, 10), "image/png")).toBeNull();
    expect(readImageDimensions(new Uint8Array(11), "image/jpeg")).toBeNull();
    expect(readImageDimensions(new TextEncoder().encode("<script>alert(1)</script>"), "image/webp")).toBeNull();
  });
});
