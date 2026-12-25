import { getStorageAdapter, STORAGE_KEY_REGEX } from "@/lib/storage";
import { isDemoMode } from "@/lib/env";

// سرویس‌دهی امن فایل‌های ذخیره‌شده در storage/uploads (خارج از public).
export async function GET(_request: Request, ctx: { params: Promise<{ key: string[] }> }) {
  // در حالت demo هیچ فایلی از فایل‌سیستم محلی خوانده نمی‌شود؛ تصاویر نمونه از public سرو می‌شوند.
  if (isDemoMode()) {
    return new Response("Not found", { status: 404, headers: { "X-Content-Type-Options": "nosniff" } });
  }
  const { key } = await ctx.params;
  if (!Array.isArray(key) || key.length !== 2) {
    return new Response("Not found", { status: 404, headers: { "X-Content-Type-Options": "nosniff" } });
  }
  const storageKey = key.join("/");
  if (!STORAGE_KEY_REGEX.test(storageKey)) {
    return new Response("Not found", { status: 404, headers: { "X-Content-Type-Options": "nosniff" } });
  }

  try {
    const file = await getStorageAdapter().read(storageKey);
    if (!file) {
      return new Response("Not found", { status: 404, headers: { "X-Content-Type-Options": "nosniff" } });
    }
    const body = new Uint8Array(file.bytes);
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": file.mimeType,
        "Content-Length": String(body.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch {
    return new Response("Not found", { status: 404, headers: { "X-Content-Type-Options": "nosniff" } });
  }
}
