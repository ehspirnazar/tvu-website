import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_READ_ONLY_CODE, DEMO_READ_ONLY_MESSAGE, demoReadOnlyResult } from "@/lib/demo/guard";

vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));
vi.mock("next-auth", () => ({ AuthError: class AuthError extends Error {} }));
vi.mock("@/lib/auth", () => ({
  auth: vi.fn(async () => null),
  signIn: vi.fn(),
  signOut: vi.fn(),
  identifierKey: (identifier: string) => `login:id:${identifier}`,
  ipKey: (ip: string | null) => `login:ip:${ip ?? "unknown"}`,
}));
vi.mock("@/lib/auth/session", () => ({
  assertAdmin: vi.fn(async () => {
    throw new Error("assertAdmin must not be called in demo mode");
  }),
  UnauthorizedError: class UnauthorizedError extends Error {},
  PasswordChangeRequiredError: class PasswordChangeRequiredError extends Error {},
}));
vi.mock("@/lib/auth/password", () => ({ hashPassword: vi.fn(), verifyPassword: vi.fn(), burnVerify: vi.fn() }));
vi.mock("@/lib/auth/rate-limit", () => ({
  clearAttempts: vi.fn(),
  isLocked: vi.fn(async () => false),
  recordFailure: vi.fn(),
}));
vi.mock("@/lib/auth/rate-limit-core", () => ({ LOGIN_LIMITS: { identifier: {}, ip: {}, passwordChange: {} } }));

const savedEnv: Record<string, string | undefined> = {};

beforeEach(() => {
  vi.clearAllMocks();
  savedEnv.APP_MODE = process.env.APP_MODE;
  savedEnv.MONGODB_URI = process.env.MONGODB_URI;
  process.env.APP_MODE = "demo";
  delete process.env.MONGODB_URI;
});

afterEach(() => {
  for (const key of ["APP_MODE", "MONGODB_URI"] as const) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
});

async function expectBlocked(promise: Promise<unknown>) {
  const result = await promise;
  expect(result).toEqual(demoReadOnlyResult());
  expect(result).toMatchObject({ ok: false, code: DEMO_READ_ONLY_CODE, message: DEMO_READ_ONLY_MESSAGE });
}

describe("مسدودسازی یکنواخت همه Server Actionهای نوشتنی در حالت demo", () => {
  it("احراز هویت: ورود رد و خروج بدون تماس با Auth/DB به صفحه ورود هدایت می‌شود", async () => {
    const authActions = await import("@/lib/actions/auth.actions");
    const authModule = await import("@/lib/auth");

    await expectBlocked(authActions.loginAction({ identifier: "demo", password: "secret" }));
    expect(authModule.signIn).not.toHaveBeenCalled();

    await expect(authActions.logoutAction()).rejects.toThrow(/NEXT_REDIRECT:\/admin\/login/);
    expect(authModule.signOut).not.toHaveBeenCalled();
    expect(authModule.auth).not.toHaveBeenCalled();
  });

  it("اخبار: همه اکشن‌ها با پاسخ یکنواخت مسدود می‌شوند", async () => {
    const actions = await import("@/lib/actions/news.actions");
    await expectBlocked(actions.createNewsAction({}));
    await expectBlocked(actions.updateNewsAction("demo-news-1", {}));
    await expectBlocked(actions.deleteNewsAction("demo-news-1"));
    await expectBlocked(actions.submitNewsForReviewAction("demo-news-1"));
    await expectBlocked(actions.reviewNewsAction("demo-news-1", "APPROVE"));
  });

  it("اطلاعیه‌ها و رویدادها: همه اکشن‌ها مسدود می‌شوند", async () => {
    const actions = await import("@/lib/actions/content.actions");
    await expectBlocked(actions.createEntryAction("announcements", {}));
    await expectBlocked(actions.updateEntryAction("events", "demo-event-1", {}));
    await expectBlocked(actions.deleteEntryAction("announcements", "demo-announcement-1"));
    await expectBlocked(actions.submitEntryForReviewAction("events", "demo-event-1"));
    await expectBlocked(actions.reviewEntryAction("announcements", "demo-announcement-1", "APPROVE"));
  });

  it("دسته‌ها و لینک‌های سریع: همه اکشن‌ها مسدود می‌شوند", async () => {
    const actions = await import("@/lib/actions/taxonomy.actions");
    await expectBlocked(actions.createCategoryAction({}));
    await expectBlocked(actions.updateCategoryAction("demo-cat-1", {}));
    await expectBlocked(actions.setCategoryActiveAction("demo-cat-1", false));
    await expectBlocked(actions.deleteCategoryAction("demo-cat-1"));
    await expectBlocked(actions.createQuickLinkAction({}));
    await expectBlocked(actions.updateQuickLinkAction("demo-link-1", {}));
    await expectBlocked(actions.setQuickLinkActiveAction("demo-link-1", false));
    await expectBlocked(actions.deleteQuickLinkAction("demo-link-1"));
  });

  it("کاربران، پروفایل، رسانه، نمای سایت و اعلان‌ها مسدود می‌شوند", async () => {
    const users = await import("@/lib/actions/user.actions");
    await expectBlocked(users.createUserAction({}));
    await expectBlocked(users.updateUserAction("demo-admin", {}));

    const profile = await import("@/lib/actions/profile.actions");
    await expectBlocked(profile.updateProfileAction({}));

    const media = await import("@/lib/actions/media.actions");
    // ورودی نامعتبر/خالی هم بررسی نمی‌شود؛ محافظ demo پیش از هر تماس با FormData/FS/DB برمی‌گردد.
    await expectBlocked(media.uploadMediaAction(new FormData()));
    await expectBlocked(media.deleteMediaAction("demo-media-1"));

    const appearance = await import("@/lib/actions/appearance.actions");
    await expectBlocked(appearance.updateAppearanceAction({}));

    const notifications = await import("@/lib/actions/notification.actions");
    await expectBlocked(notifications.markNotificationReadAction("demo-notification-1"));
    await expectBlocked(notifications.markAllNotificationsReadAction());
    // شمارش اعلان‌ها فقط‌خواندنی است و بدون تماس با سرویس/پایگاه داده صفر برمی‌گرداند.
    await expect(notifications.getUnreadNotificationCountAction()).resolves.toEqual({ ok: true, data: { count: 0 } });
  });
});
