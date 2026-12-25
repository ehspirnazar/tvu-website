import { NextResponse, type NextRequest } from "next/server";
import { isDemoMode } from "@/lib/env";

const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

/**
 * لایه اول و سریع محافظت از /admin: بدون کوکی نشست، به صفحه ورود هدایت می‌شود.
 *
 * عمداً از wrapper خود Auth.js استفاده نمی‌کنیم: آن wrapper روی هر درخواست (حتی Prefetch)
 * کوکی نشست را دوباره می‌نویسد و می‌تواند بعد از «خروج» کوکی را زنده کند.
 * اعتبار واقعی نشست (امضای JWT، وجود کاربر و tokenVersion) در layout پنل و
 * در تک‌تک Server Actionها (assertAdmin) سمت سرور بررسی می‌شود.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  // در حالت demo پنل فقط‌خواندنی بدون نشست قابل مشاهده است؛ همه عملیات نوشتنی سمت سرور مسدود می‌شوند.
  if (isDemoMode()) return NextResponse.next();

  const hasSession = SESSION_COOKIES.some((n) => req.cookies.has(n) || req.cookies.has(`${n}.0`));
  if (!hasSession) return NextResponse.redirect(new URL("/admin/login", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
