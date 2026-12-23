import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password-core";
import { LOGIN_LIMITS, isStateLocked, nextAttemptState, type AttemptState } from "@/lib/auth/rate-limit-core";

describe("hash رمز عبور (Argon2id)", () => {
  it("هش Argon2id می‌سازد، رمز خام در آن نیست و verify کار می‌کند", async () => {
    const h = await hashPassword("S3cret-password-1");
    expect(h.startsWith("$argon2id$")).toBe(true);
    expect(h).not.toContain("S3cret");
    expect(await verifyPassword(h, "S3cret-password-1")).toBe(true);
    expect(await verifyPassword(h, "wrong")).toBe(false);
    expect(await verifyPassword("garbage", "x")).toBe(false);
  });
  it("هر هش salt متفاوت دارد", async () => {
    expect(await hashPassword("same-password-1")).not.toBe(await hashPassword("same-password-1"));
  });
});

describe("محدودسازی تلاش ورود", () => {
  const limit = LOGIN_LIMITS.identifier;
  const t0 = new Date("2026-01-01T10:00:00Z");

  it("پس از حد مجاز قفل می‌شود", () => {
    let s: AttemptState | null = null;
    for (let i = 0; i < limit.max - 1; i++) {
      s = nextAttemptState(s, new Date(t0.getTime() + i * 1000), limit);
      expect(isStateLocked(s, t0)).toBe(false);
    }
    s = nextAttemptState(s, new Date(t0.getTime() + 10_000), limit);
    expect(s.count).toBe(limit.max);
    expect(isStateLocked(s, new Date(t0.getTime() + 11_000))).toBe(true);
  });
  it("پس از پایان قفل آزاد می‌شود", () => {
    const locked: AttemptState = { count: 5, firstAttemptAt: t0, lockedUntil: new Date(t0.getTime() + limit.lockMs) };
    expect(isStateLocked(locked, new Date(t0.getTime() + limit.lockMs + 1))).toBe(false);
    const again = nextAttemptState(locked, new Date(t0.getTime() + limit.lockMs + 1), limit);
    expect(again.count).toBe(1);
    expect(again.lockedUntil).toBeNull();
  });
  it("پنجره زمانی منقضی‌شده شمارنده را صفر می‌کند", () => {
    const old: AttemptState = { count: 4, firstAttemptAt: t0, lockedUntil: null };
    const s = nextAttemptState(old, new Date(t0.getTime() + limit.windowMs + 1000), limit);
    expect(s.count).toBe(1);
  });
});
