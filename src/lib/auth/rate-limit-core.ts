export const LOGIN_LIMITS = {
  identifier: { max: 5, windowMs: 15 * 60_000, lockMs: 15 * 60_000 },
  ip: { max: 20, windowMs: 15 * 60_000, lockMs: 15 * 60_000 },
  passwordChange: { max: 5, windowMs: 15 * 60_000, lockMs: 15 * 60_000 },
} as const;

export type AttemptState = { count: number; firstAttemptAt: Date; lockedUntil: Date | null };
export type Limit = { max: number; windowMs: number; lockMs: number };

/** وضعیت جدید پس از ثبت یک تلاش ناموفق (تابع خالص و قابل تست). */
export function nextAttemptState(prev: AttemptState | null, now: Date, limit: Limit): AttemptState {
  const windowExpired = !prev || now.getTime() - prev.firstAttemptAt.getTime() > limit.windowMs;
  const lockExpired = prev?.lockedUntil ? prev.lockedUntil.getTime() <= now.getTime() : false;
  const base: AttemptState =
    windowExpired || lockExpired
      ? { count: 0, firstAttemptAt: now, lockedUntil: null }
      : { count: prev!.count, firstAttemptAt: prev!.firstAttemptAt, lockedUntil: prev!.lockedUntil };
  const count = base.count + 1;
  return {
    count,
    firstAttemptAt: base.firstAttemptAt,
    lockedUntil: count >= limit.max ? new Date(now.getTime() + limit.lockMs) : base.lockedUntil,
  };
}

export function isStateLocked(state: Pick<AttemptState, "lockedUntil"> | null, now: Date): boolean {
  return !!state?.lockedUntil && state.lockedUntil.getTime() > now.getTime();
}
