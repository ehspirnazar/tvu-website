/** استخراج IP کلاینت از هدرهای Reverse Proxy (در صورت نبود، null). */
export function getClientIp(headers: Pick<Headers, "get">): string | null {
  const forwarded = headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  const ip = first || headers.get("x-real-ip")?.trim();
  return ip ? ip.slice(0, 64) : null;
}
