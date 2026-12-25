import { expect, test, type Page } from "@playwright/test";
import type { Types } from "mongoose";
import { AdminUser, AuditLog, AuditLogImmutableError, MediaAsset, News, NewsCategory, SiteSettings } from "../../src/models";
import { getStorageAdapter } from "../../src/lib/storage";
import { ADMIN, login, loginAsAdmin, resetLoginAttempts, withE2EDb } from "./helpers";

test.beforeEach(async () => {
  await resetLoginAttempts();
});

test.describe("احراز هویت و امنیت", () => {
  test("کاربر ناشناس به همه صفحات پنل به صفحه ورود هدایت می‌شود", async ({ page }) => {
    for (const path of ["/admin", "/admin/dashboard", "/admin/news", "/admin/news/new", "/admin/logs", "/admin/profile"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login/);
    }
  });

  test("نشست خالی از API و بدون دسترسی به داده", async ({ request }) => {
    const res = await request.get("/api/auth/session");
    expect(await res.json()).toBeNull();
  });

  test("اعتبارسنجی سمت کاربر فرم ورود", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByRole("button", { name: "ورود به پنل" }).click();
    await expect(page.getByText("نام کاربری یا ایمیل را وارد کنید.")).toBeVisible();
    await expect(page.getByText("رمز عبور را وارد کنید.")).toBeVisible();
  });

  test("ورود ناموفق پیام خطا می‌دهد و ورود بدون ثبت‌نام عمومی", async ({ page }) => {
    await login(page, ADMIN.username, "wrong-password-123");
    await expect(page.getByRole("alert").filter({ hasText: "درست نیست" })).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/login/);
    // ثبت‌نام عمومی وجود ندارد: مسیر register هیچ فرم ثبت‌نامی نشان نمی‌دهد
    await page.goto("/admin/register");
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole("button", { name: /ثبت‌نام|ایجاد حساب/ })).toHaveCount(0);
  });

  test("قفل شدن پس از ۵ تلاش ناموفق", async ({ page }) => {
    for (let i = 0; i < 5; i++) {
      await login(page, "lock-test@example.com", "wrong-password-123");
      await expect(page.locator("form").getByRole("alert")).toBeVisible();
    }
    await login(page, "lock-test@example.com", "wrong-password-123");
    await expect(page.getByText("تعداد تلاش‌های ناموفق بیش از حد مجاز")).toBeVisible();
  });

  test("ورود با نام کاربری و با ایمیل، کوکی HttpOnly و خروج", async ({ page, context }) => {
    await loginAsAdmin(page);
    const cookies = await context.cookies();
    const session = cookies.find((c) => c.name.includes("session-token"));
    expect(session, "کوکی نشست").toBeTruthy();
    expect(session!.httpOnly).toBe(true);
    expect(session!.sameSite).toBe("Lax");

    await page.getByRole("button", { name: "خروج از حساب" }).first().click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin/news");
    await expect(page).toHaveURL(/\/admin\/login/);

    await login(page, ADMIN.email.toUpperCase());
    await expect(page).toHaveURL(/\/admin\/dashboard/);
  });

  test("الزام تغییر رمز در اولین ورود: پنل مسدود تا تعیین رمز جدید", async ({ page }) => {
    await login(page, "e2e-firstlogin", "First-Login-Test-1");
    await expect(page).toHaveURL(/\/admin\/profile/);
    await expect(page.getByRole("alert").filter({ hasText: "رمز عبور" })).toBeVisible();

    // تا تعیین رمز جدید، سایر صفحات پنل باز نمی‌شوند
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/admin\/profile/);

    // تعیین رمز جدید → ابطال همه نشست‌ها و هدایت به ورود با پیام تغییر رمز
    await page.locator("#currentPassword").fill("First-Login-Test-1");
    await page.locator("#newPassword").fill("Changed-Password-2");
    await page.locator("#confirmPassword").fill("Changed-Password-2");
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/login\?changed=1/);

    // ورود با رمز جدید → دسترسی کامل به پنل
    await login(page, "e2e-firstlogin", "Changed-Password-2");
    await expect(page).toHaveURL(/\/admin\/dashboard/);
  });
});

test.describe("پنل مدیریت: CRUD اخبار + لاگ", () => {
  test("چرخه کامل: ایجاد پیش‌نویس، انتشار، نمایش در سایت، ویرایش، حذف نرم و ثبت لاگ", async ({ page }) => {
    await loginAsAdmin(page);
    const stamp = Date.now();
    const title = `خبر آزمایشی ${stamp}`;
    const edited = `خبر ویرایش‌شده ${stamp}`;

    // اعتبارسنجی سمت کاربر
    await page.goto("/admin/news/new");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "ایجاد خبر" }).click();
    await expect(page.getByText("عنوان باید دست‌کم ۵ کاراکتر باشد.")).toBeVisible();
    await expect(page.getByText("دسته‌بندی را انتخاب کنید.")).toBeVisible();

    // ایجاد پیش‌نویس
    await page.locator("#title").fill(title);
    await expect(page.locator("#slug")).not.toHaveValue("");
    await page.locator("#excerpt").fill("این یک خلاصه آزمایشی برای بررسی چرخه کامل مدیریت خبر است.");
    await page.locator("#content").fill("این متن کامل آزمایشی است.\n\n## زیرعنوان\n- مورد اول\n- مورد دوم\n\nپاراگراف پایانی برای رسیدن به طول لازم متن خبر.");
    await page.locator("#categoryId").selectOption({ label: "اطلاعیه" });
    await page.getByRole("button", { name: "ایجاد خبر" }).click();
    await expect(page).toHaveURL(/\/admin\/news$/);
    await expect(page.getByRole("link", { name: title })).toBeVisible();

    // پیش‌نویس در سایت عمومی دیده نمی‌شود
    const slug = await page.getByRole("link", { name: title }).locator("xpath=following-sibling::span").textContent();
    const publicPath = slug!.trim();
    expect((await page.goto(publicPath))?.status()).toBe(404);
    await page.goto("/");
    await expect(page.getByText(title)).toHaveCount(0);

    // انتشار
    await page.goto("/admin/news");
    await page.getByRole("link", { name: title }).click();
    await page.waitForLoadState("networkidle"); // صبر برای Hydration تا انتخاب‌ها بازنویسی نشوند
    await page.locator("#status").selectOption("PUBLISHED");
    await page.locator("input[type=checkbox]").check();
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/news$/);

    // نمایش در صفحه اصلی (خبر ویژه) و جزئیات
    await page.goto("/");
    await expect(page.locator("#news").getByRole("heading", { name: title })).toBeVisible();
    await page.locator("#news").getByRole("link", { name: title }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.getByRole("heading", { name: "زیرعنوان" })).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: "مورد اول" })).toBeVisible();

    // ویرایش → بازتاب در سایت
    await page.goto("/admin/news");
    await page.getByRole("link", { name: title }).click();
    await page.waitForLoadState("networkidle");
    await page.locator("#title").fill(edited);
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/news$/);
    await page.goto("/");
    await expect(page.locator("#news").getByText(edited).first()).toBeVisible();
    await expect(page.getByText(title, { exact: true })).toHaveCount(0);

    // جست‌وجو و فیلتر در پنل
    await page.goto(`/admin/news?q=${encodeURIComponent(String(stamp))}&status=PUBLISHED`);
    await expect(page.getByRole("link", { name: edited })).toBeVisible();

    // حذف با مودال تأیید
    await page.getByRole("button", { name: new RegExp(`حذف خبر «${edited}»`) }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("حذف نرم");
    await dialog.getByRole("button", { name: "انصراف" }).click();
    await expect(page.getByRole("link", { name: edited })).toBeVisible();
    await page.getByRole("button", { name: new RegExp(`حذف خبر «${edited}»`) }).click();
    await page.getByRole("dialog").getByRole("button", { name: "بله، حذف شود" }).click();
    await expect(page.getByRole("link", { name: edited })).toHaveCount(0);

    // از سایت عمومی برداشته می‌شود
    await page.goto("/");
    await expect(page.getByText(edited)).toHaveCount(0);
    expect((await page.goto(publicPath))?.status()).toBe(404);

    // لاگ‌ها: ایجاد، ویرایش، حذف
    await page.goto("/admin/logs");
    const rows = page.locator("tbody tr");
    await expect(rows.filter({ hasText: `حذف (نرم) خبر «${edited}»` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `ویرایش خبر «${edited}»` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `ایجاد خبر «${title}»` })).toHaveCount(1);

    // فیلتر نوع و جزئیات تفاوت
    await page.locator("#action").selectOption("UPDATE");
    await page.getByRole("button", { name: "اعمال فیلتر" }).click();
    await expect(page).toHaveURL(/action=UPDATE/);
    const updateRow = page.locator("tbody tr").filter({ hasText: `ویرایش خبر «${edited}»` });
    await updateRow.getByRole("button", { name: "جزئیات" }).click();
    const modal = page.getByRole("dialog");
    await expect(modal.getByRole("row").filter({ hasText: "عنوان" })).toContainText(title);
    await expect(modal.getByRole("row").filter({ hasText: "عنوان" })).toContainText(edited);
  });

  test("لاگ‌ها در سطح مدل داده غیرقابل ویرایش و حذف‌اند", async () => {
    await withE2EDb(async () => {
      const log = await AuditLog.findOne().sort({ createdAt: -1 }).select("_id description").lean<{ _id: Types.ObjectId } | null>();
      expect(log, "حداقل یک لاگ برای آزمون لازم است").toBeTruthy();
      const updateErr = await AuditLog.updateOne({ _id: log!._id }, { $set: { description: "x" } }).then(
        () => null,
        (e: unknown) => e,
      );
      expect(updateErr).toBeInstanceOf(AuditLogImmutableError);
      const deleteErr = await AuditLog.deleteOne({ _id: log!._id }).then(
        () => null,
        (e: unknown) => e,
      );
      expect(deleteErr).toBeInstanceOf(AuditLogImmutableError);
      // سند دست‌نخورده باقی مانده است
      const after = await AuditLog.findById(log!._id).select("description").lean<{ description: string } | null>();
      expect(after?.description).not.toBe("x");
    });
  });

  test("داشبورد آمار واقعی نشان می‌دهد", async ({ page }) => {
    await loginAsAdmin(page);
    await expect(page.getByText("کل اخبار")).toBeVisible();
    await expect(page.getByText("آخرین تغییرات ثبت‌شده")).toBeVisible();
    await expect(page.locator("section").filter({ hasText: "آخرین تغییرات ثبت‌شده" }).locator("li").first()).toBeVisible();
  });
});

test.describe("گردش کاری خبر", () => {
  test("نویسنده ارسال می‌کند، ویرایشگر درخواست اصلاح می‌دهد و سپس منتشر می‌کند", async ({ page, browser }) => {
    const stamp = Date.now();
    const newsTitle = `خبر گردش کاری ${stamp}`;
    const editedTitle = `خبر گردش کاری اصلاح‌شده ${stamp}`;
    const reviewNote = "لطفاً عنوان خبر را دقیق‌تر بنویسید.";

    // ۱) نویسنده خبر را می‌سازد و برای بررسی ارسال می‌کند
    await login(page, "e2e-author", "Author-Test-Pass-1");
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await page.goto("/admin/news/new");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("#status option[value=PUBLISHED]")).toHaveCount(0);
    await page.locator("#title").fill(newsTitle);
    await page.locator("#excerpt").fill("این خلاصه آزمایشی برای بررسی گردش کاری خبر در پنل مدیریت است.");
    await page.locator("#content").fill(
      "این متن کامل آزمایشی برای گردش کاری خبر است.\n\n## بخش اول\n- مورد اول\n- مورد دوم\n\nپاراگراف پایانی برای رسیدن به حداقل طول متن خبر.",
    );
    await page.locator("#categoryId").selectOption({ label: "اطلاعیه" });
    await page.getByRole("button", { name: "ایجاد خبر" }).click();
    await expect(page).toHaveURL(/\/admin\/news$/);
    await page.getByRole("link", { name: newsTitle }).click();
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("news-status")).toHaveText("پیش‌نویس");
    await page.getByRole("button", { name: "ارسال برای بررسی" }).click();
    await expect(page.getByTestId("news-status")).toHaveText("در انتظار بررسی");
    // نویسنده دکمه بررسی ندارد
    await expect(page.getByRole("button", { name: "تأیید و انتشار" })).toHaveCount(0);

    // ۲) ویرایشگر درخواست اصلاح با یادداشت می‌دهد
    const editorCtx = await browser.newContext();
    const editor = await editorCtx.newPage();
    await login(editor, "e2e-editor", "Editor-Test-Pass-1");
    await expect(editor).toHaveURL(/\/admin\/dashboard/);
    // اعلان ارسال برای بررسی به ویرایشگر می‌رسد و زنگ نوار بالا شمارش را نشان می‌دهد
    await expect(editor.getByTestId("notification-badge")).toHaveText("۱");
    await editor.goto("/admin/news?status=PENDING_REVIEW");
    await editor.getByRole("link", { name: newsTitle }).click();
    await editor.waitForLoadState("networkidle");
    // ویرایشگر مالک خبر نیست → فرم ویرایش نمایش داده نمی‌شود
    await expect(editor.getByRole("alert").filter({ hasText: "اجازه ویرایش متن این خبر را ندارید" })).toBeVisible();
    await editor.getByRole("button", { name: "درخواست اصلاح" }).click();
    const dialog = editor.getByRole("dialog");
    await dialog.getByRole("button", { name: "ثبت درخواست اصلاح" }).click();
    await expect(dialog.getByRole("alert")).toContainText("دلیل درخواست اصلاح");
    await dialog.locator("#review-note").fill(reviewNote);
    await dialog.getByRole("button", { name: "ثبت درخواست اصلاح" }).click();
    await expect(editor.getByTestId("news-status")).toHaveText("پیش‌نویس");
    await expect(editor.getByText(reviewNote)).toBeVisible();

    // ۳) نویسنده یادداشت را می‌بیند، عنوان را اصلاح می‌کند و دوباره ارسال می‌کند
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(reviewNote)).toBeVisible();
    // اعلان درخواست اصلاح برای نویسنده: زنگ شمارش، صفحه اعلان‌ها و علامت‌گذاری خوانده‌شده
    const newsUrl = page.url();
    await expect(page.getByTestId("notification-badge")).toHaveText("۱");
    await page.getByTestId("notification-bell").click();
    await expect(page).toHaveURL(/\/admin\/notifications$/);
    const changeItem = page.getByTestId("notification-item").filter({ hasText: "درخواست اصلاح خبر" });
    await expect(changeItem).toHaveCount(1);
    await expect(changeItem).toContainText(reviewNote);
    await changeItem.getByRole("button", { name: /علامت‌گذاری اعلان/ }).click();
    await expect(page.getByTestId("notification-badge")).toHaveCount(0);
    await expect(changeItem).toHaveAttribute("data-unread", "false");
    await page.goto(newsUrl);
    await page.waitForLoadState("networkidle");
    await page.locator("#title").fill(editedTitle);
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/news$/);
    await page.getByRole("link", { name: editedTitle }).click();
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "ارسال برای بررسی" }).click();
    await expect(page.getByTestId("news-status")).toHaveText("در انتظار بررسی");

    // ۴) ویرایشگر تأیید و منتشر می‌کند و خبر در سایت عمومی دیده می‌شود
    await editor.reload();
    await editor.waitForLoadState("networkidle");
    await editor.getByRole("button", { name: "تأیید و انتشار" }).click();
    await expect(editor.getByTestId("news-status")).toHaveText("منتشرشده");
    await editorCtx.close();

    await page.goto("/news");
    await expect(page.getByRole("link", { name: editedTitle }).first()).toBeVisible();

    // ۴ب) اعلان انتشار برای نویسنده؛ فیلتر خوانده‌نشده و «خواندن همه» نشانگر زنگ را خالی می‌کند
    await page.goto("/admin/notifications?filter=unread");
    const publishItem = page.getByTestId("notification-item").filter({ hasText: "خبر شما منتشر شد" });
    await expect(publishItem).toHaveCount(1);
    await expect(publishItem).toContainText(editedTitle);
    await expect(page.getByTestId("notification-badge")).toHaveText("۱");
    await page.getByRole("button", { name: "خواندن همه" }).click();
    await expect(page.getByTestId("notification-badge")).toHaveCount(0);
    await expect(page.getByText("اعلان خوانده‌نشده‌ای وجود ندارد")).toBeVisible();
    await page.goto("/admin/notifications");
    await expect(page.getByTestId("notification-item")).toHaveCount(2);

    // ۵) هر سه رویداد گردش کاری در لاگ ثبت شده‌اند
    await page.goto("/admin/logs");
    const rows = page.locator("tbody tr");
    await expect(rows.filter({ hasText: `ارسال خبر «${newsTitle}» برای بررسی` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `درخواست اصلاح خبر «${newsTitle}»` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `تأیید و انتشار خبر «${editedTitle}»` })).toHaveCount(1);
  });
});

test.describe("اطلاعیه‌ها و رویدادها", () => {
  test("گردش کاری اطلاعیه: نویسنده ایجاد و ارسال می‌کند، ویرایشگر تأیید و منتشر می‌کند", async ({ page, browser }) => {
    const stamp = Date.now();
    const title = `اطلاعیه گردش کاری ${stamp}`;
    const summary = "این خلاصه آزمایشی برای بررسی گردش کاری اطلاعیه در پنل مدیریت است.";
    const content = "این متن کامل آزمایشی برای گردش کاری اطلاعیه است و طول کافی برای اعتبارسنجی دارد.";

    // ۱) نویسنده اطلاعیه را با اولویت فوری، سنجاق و انقضا می‌سازد و برای بررسی ارسال می‌کند
    await login(page, "e2e-author", "Author-Test-Pass-1");
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await page.goto("/admin/announcements/new");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("#status option[value=PUBLISHED]")).toHaveCount(0);
    await page.locator("#title").fill(title);
    await page.locator("#summary").fill(summary);
    await page.locator("#content").fill(content);
    await page.locator("#priority").selectOption("urgent");
    await page.locator("#isPinned").check();
    await page.locator("#expiresAt").fill("2027-01-15T12:30");
    await page.getByRole("button", { name: "ایجاد اطلاعیه" }).click();
    await expect(page).toHaveURL(/\/admin\/announcements$/);
    const row = page.locator("tbody tr").filter({ hasText: title });
    await expect(row).toBeVisible();
    await expect(row).toContainText("فوری");
    await expect(row).toContainText("سنجاق‌شده");
    await page.getByRole("link", { name: title }).click();
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("content-status")).toHaveText("پیش‌نویس");
    await expect(page.locator("#priority")).toHaveValue("urgent");
    await expect(page.locator("#isPinned")).toBeChecked();
    await expect(page.locator("#expiresAt")).toHaveValue("2027-01-15T12:30");
    await page.getByRole("button", { name: "ارسال برای بررسی" }).click();
    await expect(page.getByTestId("content-status")).toHaveText("در انتظار بررسی");

    // ۲) ویرایشگر اعلان ارسال را می‌بیند، فرم ویرایش برایش مخفی است و تأیید و منتشر می‌کند
    const editorCtx = await browser.newContext();
    const editor = await editorCtx.newPage();
    await login(editor, "e2e-editor", "Editor-Test-Pass-1");
    await expect(editor).toHaveURL(/\/admin\/dashboard/);
    await editor.goto("/admin/notifications");
    const submittedItem = editor.getByTestId("notification-item").filter({ hasText: title });
    await expect(submittedItem).toHaveCount(1);
    await expect(submittedItem).toContainText("اطلاعیه در انتظار بررسی");
    await editor.goto("/admin/announcements?status=PENDING_REVIEW");
    await editor.getByRole("link", { name: title }).click();
    await editor.waitForLoadState("networkidle");
    await expect(editor.getByRole("alert").filter({ hasText: "اجازه ویرایش متن این اطلاعیه را ندارید" })).toBeVisible();
    await expect(editor.getByTestId("content-status")).toHaveText("در انتظار بررسی");
    await editor.getByRole("button", { name: "تأیید و انتشار" }).click();
    await expect(editor.getByTestId("content-status")).toHaveText("منتشرشده");
    await editorCtx.close();

    // ۳) نویسنده وضعیت منتشرشده و اعلان انتشار را می‌بیند
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("content-status")).toHaveText("منتشرشده");
    await page.getByTestId("notification-bell").click();
    await expect(page).toHaveURL(/\/admin\/notifications$/);
    const publishedItem = page.getByTestId("notification-item").filter({ hasText: title });
    await expect(publishedItem).toHaveCount(1);
    await expect(publishedItem).toContainText("اطلاعیه شما منتشر شد");

    // ۴) ارسال و تأیید در گزارش فعالیت‌ها ثبت شده‌اند
    await page.goto("/admin/logs");
    const rows = page.locator("tbody tr");
    await expect(rows.filter({ hasText: `ارسال اطلاعیه «${title}» برای بررسی` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `تأیید و انتشار اطلاعیه «${title}»` })).toHaveCount(1);
  });

  test("مدیر رویداد را ایجاد، جست‌وجو، ویرایش و حذف می‌کند و در لاگ ثبت می‌شود", async ({ page }) => {
    const stamp = Date.now();
    const title = `رویداد آزمایشی ${stamp}`;
    const editedTitle = `رویداد آزمایشی ویرایش‌شده ${stamp}`;

    await loginAsAdmin(page);
    await page.goto("/admin/events/new");
    await page.waitForLoadState("networkidle");
    await page.locator("#title").fill(title);
    await page.locator("#summary").fill("این خلاصه آزمایشی برای رویداد پنل مدیریت است.");
    await page
      .locator("#content")
      .fill("این متن کامل آزمایشی برای رویداد است.\n\n## برنامه\n- سخنرانی\n- پرسش و پاسخ\n\nپاراگراف پایانی برای رسیدن به حداقل طول متن رویداد.");
    await page.locator("#startAt").fill("2027-02-10T09:00");
    await page.locator("#endAt").fill("2027-02-10T11:30");
    await page.locator("#location").fill("تالار اصلی دانشگاه");
    await page.locator("#status").selectOption("PUBLISHED");
    await page.getByRole("button", { name: "ایجاد رویداد" }).click();
    await expect(page).toHaveURL(/\/admin\/events$/);
    const row = page.locator("tbody tr").filter({ hasText: title });
    await expect(row).toBeVisible();
    await expect(row).toContainText("تالار اصلی دانشگاه");
    await expect(row).toContainText("منتشرشده");

    // ویرایش با مقادیر پیش‌پرشده شامل تاریخ‌های محلی
    await page.getByRole("link", { name: title }).click();
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("content-status")).toHaveText("منتشرشده");
    await expect(page.locator("#location")).toHaveValue("تالار اصلی دانشگاه");
    await expect(page.locator("#startAt")).toHaveValue("2027-02-10T09:00");
    await expect(page.locator("#endAt")).toHaveValue("2027-02-10T11:30");
    await page.locator("#title").fill(editedTitle);
    await page.locator("#location").fill("آمفی‌تئاتر مرکزی");
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/events$/);
    await expect(page.getByRole("link", { name: editedTitle })).toBeVisible();

    // جست‌وجو در فهرست
    await page.locator("#q").fill(String(stamp));
    await page.getByRole("button", { name: "اعمال" }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/events\\?q=${stamp}`));
    await expect(page.getByRole("link", { name: editedTitle })).toBeVisible();

    // حذف نرم
    await page.getByRole("link", { name: editedTitle }).click();
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: `حذف رویداد «${editedTitle}»` }).click();
    await page.getByRole("dialog").getByRole("button", { name: "بله، حذف شود" }).click();
    await expect(page).toHaveURL(/\/admin\/events$/);
    await expect(page.getByRole("link", { name: editedTitle })).toHaveCount(0);

    // ثبت ایجاد/ویرایش/حذف در گزارش فعالیت‌ها
    await page.goto("/admin/logs");
    const rows = page.locator("tbody tr");
    await expect(rows.filter({ hasText: `ایجاد رویداد «${title}»` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `ویرایش رویداد «${editedTitle}»` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `حذف رویداد «${editedTitle}»` })).toHaveCount(1);
  });
});

test.describe("حوزه‌های آموزشی و لینک‌های سریع", () => {
  test("مدیریت حوزه آموزشی: ایجاد، نمایش عمومی، ویرایش، تغییر وضعیت، حذف و ثبت لاگ", async ({ page }) => {
    const stamp = Date.now();
    const slug = `e2e-cat-${stamp}`;
    const title = `حوزه آزمایشی ${stamp}`;
    const editedTitle = `حوزه آزمایشی ویرایش‌شده ${stamp}`;

    await loginAsAdmin(page);
    await page.goto("/admin/categories/new");
    await page.waitForLoadState("networkidle");

    // اعتبارسنجی کلاینت
    await page.getByRole("button", { name: "ایجاد حوزه آموزشی" }).click();
    await expect(page.getByText("عنوان باید دست‌کم ۳ کاراکتر باشد.")).toBeVisible();

    await page.locator("#title").fill(title);
    await page.locator("#slug").fill(slug);
    await page.locator("#summary").fill("خلاصه آزمایشی حوزه برای آزمون خودکار مدیریت محتوا.");
    await page
      .locator("#description")
      .fill("توضیحات کامل آزمایشی حوزه آموزشی برای آزمون خودکار مدیریت محتوا و اعتبارسنجی.");
    await page.locator("#skills").fill("شبکه\nبرنامه‌نویسی");
    await page.locator("#icon").selectOption("cpu");
    await page.locator("#order").fill("77");
    await page.getByRole("button", { name: "ایجاد حوزه آموزشی" }).click();
    await expect(page).toHaveURL(/\/admin\/categories$/);
    await expect(page.locator("tbody tr").filter({ hasText: title })).toContainText(`/fields/${slug}`);

    // شناسه تکراری سمت سرور رد می‌شود
    await page.goto("/admin/categories/new");
    await page.waitForLoadState("networkidle");
    await page.locator("#title").fill(`${title} تکراری`);
    await page.locator("#slug").fill(slug);
    await page.locator("#summary").fill("خلاصه آزمایشی حوزه برای آزمون خودکار مدیریت محتوا.");
    await page
      .locator("#description")
      .fill("توضیحات کامل آزمایشی حوزه آموزشی برای آزمون خودکار مدیریت محتوا و اعتبارسنجی.");
    await page.getByRole("button", { name: "ایجاد حوزه آموزشی" }).click();
    await expect(page.getByText("این شناسه قبلاً استفاده شده است.")).toBeVisible();

    // نمایش در صفحه اصلی و صفحه اختصاصی حوزه
    await page.goto("/");
    await expect(page.locator("#fields").getByRole("link", { name: new RegExp(title) })).toBeVisible();
    await page.goto(`/fields/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    const skills = page.locator("section[aria-labelledby='field-skills-title'] li");
    await expect(skills).toHaveCount(2);
    await expect(skills.filter({ hasText: "شبکه" })).toHaveCount(1);
    await expect(skills.filter({ hasText: "برنامه‌نویسی" })).toHaveCount(1);

    // ویرایش با مقادیر پیش‌پرشده
    await page.goto("/admin/categories");
    await page.getByRole("link", { name: title }).click();
    await page.waitForLoadState("networkidle");
    await expect(page.locator("#title")).toHaveValue(title);
    await expect(page.locator("#slug")).toHaveValue(slug);
    await expect(page.locator("#skills")).toHaveValue("شبکه\nبرنامه‌نویسی");
    await expect(page.locator("#order")).toHaveValue("77");
    await page.locator("#title").fill(editedTitle);
    await page.locator("#order").fill("12");
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/categories$/);
    await expect(page.locator("tbody tr").filter({ hasText: editedTitle })).toBeVisible();

    // غیرفعال‌سازی: از سایت عمومی حذف می‌شود و صفحه اختصاصی ۴۰۴ می‌دهد
    const row = page.locator("tbody tr").filter({ hasText: editedTitle });
    await row.getByRole("switch", { name: `غیرفعال‌سازی حوزه آموزشی «${editedTitle}»` }).click();
    await expect(
      page.getByRole("switch", { name: `فعال‌سازی حوزه آموزشی «${editedTitle}»` }),
    ).toHaveAttribute("aria-checked", "false");
    const hidden = await page.goto(`/fields/${slug}`);
    expect(hidden?.status()).toBe(404);

    // فعال‌سازی مجدد
    await page.goto("/admin/categories");
    await page
      .locator("tbody tr")
      .filter({ hasText: editedTitle })
      .getByRole("switch", { name: `فعال‌سازی حوزه آموزشی «${editedTitle}»` })
      .click();
    await expect(
      page.getByRole("switch", { name: `غیرفعال‌سازی حوزه آموزشی «${editedTitle}»` }),
    ).toHaveAttribute("aria-checked", "true");

    // حذف از فهرست
    await page
      .locator("tbody tr")
      .filter({ hasText: editedTitle })
      .getByRole("button", { name: `حذف حوزه آموزشی «${editedTitle}»` })
      .click();
    await page.getByRole("dialog").getByRole("button", { name: "بله، حذف شود" }).click();
    await expect(page.locator("tbody tr").filter({ hasText: editedTitle })).toHaveCount(0);
    const afterDelete = await page.goto(`/fields/${slug}`);
    expect(afterDelete?.status()).toBe(404);

    // ثبت ایجاد/ویرایش/تغییر وضعیت/حذف در گزارش فعالیت‌ها
    await page.goto("/admin/logs");
    const rows = page.locator("tbody tr");
    await expect(rows.filter({ hasText: `ایجاد حوزه آموزشی «${title}»` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `ویرایش حوزه آموزشی «${editedTitle}»` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `تغییر وضعیت حوزه آموزشی «${editedTitle}» به غیرفعال` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `تغییر وضعیت حوزه آموزشی «${editedTitle}» به فعال` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `حذف حوزه آموزشی «${editedTitle}»` })).toHaveCount(1);
  });

  test("مدیریت لینک سریع: ایجاد با استخراج دامنه، نمایش عمومی، ویرایش، تغییر وضعیت، حذف و ثبت لاگ", async ({ page }) => {
    const stamp = Date.now();
    const title = `لینک آزمایشی ${stamp}`;
    const editedTitle = `لینک آزمایشی ویرایش‌شده ${stamp}`;
    const host = `e2e-link-${stamp}.example.com`;
    const href = `https://${host}/start`;
    const editedHost = `e2e-link-${stamp}-edited.example.com`;
    const editedHref = `https://${editedHost}/next`;

    await loginAsAdmin(page);
    await page.goto("/admin/quick-links/new");
    await page.waitForLoadState("networkidle");

    // اعتبارسنجی کلاینت
    await page.getByRole("button", { name: "ایجاد لینک سریع" }).click();
    await expect(page.getByText("عنوان باید دست‌کم ۳ کاراکتر باشد.")).toBeVisible();
    await expect(page.getByText("نشانی لینک را وارد کنید.")).toBeVisible();

    await page.locator("#title").fill(title);
    await page.locator("#href").fill("ftp://example.com/file");
    await page.getByRole("button", { name: "ایجاد لینک سریع" }).click();
    await expect(page.getByText("نشانی لینک باید با http:// یا https:// شروع شود و معتبر باشد.")).toBeVisible();

    await page.locator("#href").fill(href);
    await page.locator("#description").fill("توضیح آزمایشی برای لینک سریع آزمون خودکار.");
    await page.locator("#icon").selectOption("video");
    await page.locator("#order").fill("88");
    await page.getByRole("button", { name: "ایجاد لینک سریع" }).click();
    await expect(page).toHaveURL(/\/admin\/quick-links$/);
    const row = page.locator("tbody tr").filter({ hasText: title });
    await expect(row).toContainText(host);
    await expect(row).toContainText(href);

    // نمایش در بخش خدمات صفحه اصلی با target/rel ایمن
    await page.goto("/");
    const publicLink = page.locator(`#services a[href="${href}"]`);
    await expect(publicLink).toHaveCount(1);
    await expect(publicLink).toHaveAttribute("target", "_blank");
    await expect(publicLink).toHaveAttribute("rel", /noopener/);

    // ویرایش: دامنه از نشانی جدید استخراج می‌شود
    await page.goto("/admin/quick-links");
    await page.getByRole("link", { name: title }).click();
    await page.waitForLoadState("networkidle");
    await expect(page.locator("#title")).toHaveValue(title);
    await expect(page.locator("#href")).toHaveValue(href);
    await expect(page.locator("#order")).toHaveValue("88");
    await page.locator("#title").fill(editedTitle);
    await page.locator("#href").fill(editedHref);
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/quick-links$/);
    const editedRow = page.locator("tbody tr").filter({ hasText: editedTitle });
    await expect(editedRow).toContainText(editedHost);

    await page.goto("/");
    await expect(page.locator(`#services a[href="${editedHref}"]`)).toHaveCount(1);
    await expect(page.locator(`#services a[href="${href}"]`)).toHaveCount(0);

    // غیرفعال‌سازی: از سایت عمومی حذف می‌شود
    await page.goto("/admin/quick-links");
    await page
      .locator("tbody tr")
      .filter({ hasText: editedTitle })
      .getByRole("switch", { name: `غیرفعال‌سازی لینک سریع «${editedTitle}»` })
      .click();
    await expect(
      page.getByRole("switch", { name: `فعال‌سازی لینک سریع «${editedTitle}»` }),
    ).toHaveAttribute("aria-checked", "false");
    await page.goto("/");
    await expect(page.locator(`#services a[href="${editedHref}"]`)).toHaveCount(0);

    // فعال‌سازی مجدد
    await page.goto("/admin/quick-links");
    await page
      .locator("tbody tr")
      .filter({ hasText: editedTitle })
      .getByRole("switch", { name: `فعال‌سازی لینک سریع «${editedTitle}»` })
      .click();
    await expect(
      page.getByRole("switch", { name: `غیرفعال‌سازی لینک سریع «${editedTitle}»` }),
    ).toHaveAttribute("aria-checked", "true");

    // حذف از فهرست
    await page
      .locator("tbody tr")
      .filter({ hasText: editedTitle })
      .getByRole("button", { name: `حذف لینک سریع «${editedTitle}»` })
      .click();
    await page.getByRole("dialog").getByRole("button", { name: "بله، حذف شود" }).click();
    await expect(page.locator("tbody tr").filter({ hasText: editedTitle })).toHaveCount(0);
    await page.goto("/");
    await expect(page.locator(`#services a[href="${editedHref}"]`)).toHaveCount(0);

    // ثبت ایجاد/ویرایش/تغییر وضعیت/حذف در گزارش فعالیت‌ها
    await page.goto("/admin/logs");
    const rows = page.locator("tbody tr");
    await expect(rows.filter({ hasText: `ایجاد لینک سریع «${title}»` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `ویرایش لینک سریع «${editedTitle}»` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `تغییر وضعیت لینک سریع «${editedTitle}» به غیرفعال` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `تغییر وضعیت لینک سریع «${editedTitle}» به فعال` })).toHaveCount(1);
    await expect(rows.filter({ hasText: `حذف لینک سریع «${editedTitle}»` })).toHaveCount(1);
  });

  test("مدیر بدون مجوز به حوزه‌های آموزشی و لینک‌های سریع دسترسی ندارد", async ({ page }) => {
    await login(page, "e2e-plainadmin", "Plain-Admin-Test-1");
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await page.goto("/admin/categories");
    await expect(page.getByRole("alert").filter({ hasText: "اجازه مدیریت حوزه‌های آموزشی را ندارید" })).toBeVisible();
    await page.goto("/admin/quick-links");
    await expect(page.getByRole("alert").filter({ hasText: "اجازه مدیریت لینک‌های سریع را ندارید" })).toBeVisible();
  });
});

test.describe("کتابخانه رسانه", () => {
  // PNG یک‌پیکسلی معتبر (۱×۱) برای آزمون بارگذاری واقعی.
  const TINY_PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
    "base64",
  );

  test("بارگذاری، اعتبارسنجی، جست‌وجو، محافظ حذف در استفاده، حذف و ثبت لاگ", async ({ page, request }) => {
    const stamp = Date.now();
    const filename = `e2e-media-${stamp}.png`;
    const badFilename = `e2e-bad-${stamp}.png`;
    const categoryTitle = `حوزه تصویر آزمایشی ${stamp}`;
    const categorySlug = `e2e-media-cat-${stamp}`;

    await loginAsAdmin(page);
    await page.goto("/admin/media");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("کتابخانه رسانه");

    // محتوای غیرتصویری حتی با پسوند و MIME جعلی سمت سرور رد می‌شود (Magic Bytes).
    await page.locator("#media-file").setInputFiles({
      name: badFilename,
      mimeType: "image/png",
      buffer: Buffer.from("not-an-image"),
    });
    await page.getByRole("button", { name: "بارگذاری تصویر" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "فقط تصاویر JPEG، PNG و WebP مجاز هستند." })).toBeVisible();

    // بارگذاری تصویر معتبر
    await page.locator("#media-file").setInputFiles({ name: filename, mimeType: "image/png", buffer: TINY_PNG });
    await page.getByRole("button", { name: "بارگذاری تصویر" }).click();
    const card = page.getByTestId("media-card").filter({ hasText: filename });
    await expect(card).toHaveCount(1);
    await expect(card).toContainText("۱×۱ پیکسل");
    await expect(card).toContainText("استفاده‌نشده");

    // پیش‌نمایش، متادیتا و نشانی قابل سرویس‌دهی
    await card.getByRole("button", { name: `پیش‌نمایش تصویر «${filename}»` }).first().click();
    const preview = page.getByRole("dialog");
    await expect(preview).toBeVisible();
    const mediaUrl = (await preview.getByTestId("media-url").innerText()).trim();
    expect(mediaUrl).toMatch(/^\/api\/media\/images\/[0-9a-f-]+\.png$/);
    const served = await request.get(mediaUrl);
    expect(served.status()).toBe(200);
    expect(served.headers()["content-type"]).toBe("image/png");
    await preview.getByLabel("بستن", { exact: true }).click();
    await expect(preview).toBeHidden();

    // جست‌وجو و فیلتر نوع فایل
    await page.locator("#q").fill(filename);
    await page.getByRole("button", { name: "اعمال" }).click();
    await expect(page.getByTestId("media-card")).toHaveCount(1);
    await expect(page.getByText("۱ تصویر مطابق فیلتر")).toBeVisible();
    await page.locator("#mime").selectOption("image/jpeg");
    await page.getByRole("button", { name: "اعمال" }).click();
    await expect(page.getByText("تصویری با این فیلتر پیدا نشد")).toBeVisible();
    await page.getByRole("link", { name: "پاک کردن", exact: true }).click();
    await expect(page.getByTestId("media-card").filter({ hasText: filename })).toHaveCount(1);

    // ارجاع به تصویر از یک حوزه آموزشی: حذف تصویر مسدود می‌شود
    await page.goto("/admin/categories/new");
    await page.waitForLoadState("networkidle");
    await page.locator("#title").fill(categoryTitle);
    await page.locator("#slug").fill(categorySlug);
    await page.locator("#summary").fill("خلاصه آزمایشی حوزه دارای تصویر برای آزمون کتابخانه رسانه.");
    await page.locator("#description").fill("توضیحات کامل آزمایشی حوزه دارای تصویر برای آزمون خودکار کتابخانه رسانه.");
    await page.locator("#image").fill(mediaUrl);
    await page.getByRole("button", { name: "ایجاد حوزه آموزشی" }).click();
    await expect(page).toHaveURL(/\/admin\/categories$/);

    await page.goto(`/admin/media?q=${encodeURIComponent(filename)}`);
    const usedCard = page.getByTestId("media-card").filter({ hasText: filename });
    await expect(usedCard).toHaveCount(1);
    await expect(usedCard).toContainText("در استفاده: ۱ مورد");
    await expect(usedCard.getByRole("button", { name: `حذف تصویر «${filename}»` })).toBeDisabled();

    // پس از حذف حوزه، تصویر آزاد و قابل حذف می‌شود
    await page.goto("/admin/categories");
    await page
      .locator("tbody tr")
      .filter({ hasText: categoryTitle })
      .getByRole("button", { name: `حذف حوزه آموزشی «${categoryTitle}»` })
      .click();
    await page.getByRole("dialog").getByRole("button", { name: "بله، حذف شود" }).click();
    await expect(page.locator("tbody tr").filter({ hasText: categoryTitle })).toHaveCount(0);

    await page.goto(`/admin/media?q=${encodeURIComponent(filename)}`);
    const freeCard = page.getByTestId("media-card").filter({ hasText: filename });
    await expect(freeCard).toContainText("استفاده‌نشده");
    await freeCard.getByRole("button", { name: `حذف تصویر «${filename}»` }).click();
    await page.getByRole("dialog").getByRole("button", { name: "بله، حذف شود" }).click();
    await expect(page.getByTestId("media-card")).toHaveCount(0);
    const gone = await request.get(mediaUrl);
    expect(gone.status()).toBe(404);

    // ثبت بارگذاری و حذف در گزارش فعالیت‌ها
    await page.goto("/admin/logs");
    const rows = page.locator("tbody tr");
    const uploadRow = rows.filter({ hasText: `بارگذاری تصویر «${filename}»` });
    await expect(uploadRow).toHaveCount(1);
    await expect(uploadRow).toContainText("بارگذاری رسانه");
    const deleteRow = rows.filter({ hasText: `حذف تصویر «${filename}»` });
    await expect(deleteRow).toHaveCount(1);
    await expect(deleteRow).toContainText("حذف رسانه");
  });

  test("مدیر بدون مجوز به کتابخانه رسانه دسترسی ندارد", async ({ page }) => {
    await login(page, "e2e-plainadmin", "Plain-Admin-Test-1");
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await page.goto("/admin/media");
    await expect(page.getByRole("alert").filter({ hasText: "اجازه مدیریت رسانه را ندارید" })).toBeVisible();
    await expect(page.locator("#media-file")).toHaveCount(0);
  });
});

test.describe("نمای سایت", () => {
  // PNG یک‌پیکسلی معتبر (۱×۱) برای آزمون انتخاب از کتابخانه رسانه.
  const TINY_PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
    "base64",
  );

  async function chooseFromLibrary(page: Page, pickerTestId: string, filename: string) {
    const picker = page.getByTestId(`media-picker-${pickerTestId}`);
    await picker.locator("button").first().click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await dialog.locator('input[type="search"]').fill(filename);
    await dialog.getByRole("button", { name: `انتخاب تصویر «${filename}»` }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(picker.getByRole("button", { name: /^تغییر تصویر/ })).toBeVisible();
  }

  async function resetAppearanceDefaults() {
    await withE2EDb(async () => {
      await SiteSettings.updateOne(
        { _id: "site" },
        {
          $set: {
            siteName: "دانشگاه ملی مهارت",
            primaryPalette: "blueprint",
            logoMediaId: null,
            heroImageMediaId: null,
            defaultNewsImageMediaId: null,
            sectionImages: { hero: null, news: null, fields: null, services: null },
          },
        },
      );
    });
  }

  test("مدیر ارشد نام، پالت، لوگو و تصاویر را ذخیره می‌کند و در سایت عمومی و لاگ‌ها دیده می‌شود", async ({
    page,
    context,
  }) => {
    test.setTimeout(90_000);
    const stamp = Date.now();
    const filename = `e2e-appearance-${stamp}.png`;
    const newSiteName = `دانشگاه نمونه ${stamp}`;
    const newsSlug = `e2e-appearance-noimg-${stamp}`;
    const newsTitle = `خبر بدون تصویر آزمایشی ${stamp}`;
    let uploadUrl = "";

    try {
      await loginAsAdmin(page);

      // بارگذاری تصویر آزمایشی در کتابخانه رسانه
      await page.goto("/admin/media");
      await page.locator("#media-file").setInputFiles({ name: filename, mimeType: "image/png", buffer: TINY_PNG });
      await page.getByRole("button", { name: "بارگذاری تصویر" }).click();
      await expect(page.getByTestId("media-card").filter({ hasText: filename })).toHaveCount(1);
      uploadUrl = await withE2EDb(async () => {
        const media = await MediaAsset.findOne({ originalName: filename }).select("url").lean<{ url: string } | null>();
        return media?.url ?? "";
      });
      expect(uploadUrl).toMatch(/^\/api\/media\/images\/[0-9a-f-]+\.png$/);

      // خبر آزمایشی بدون تصویر برای بررسی تصویر پیش‌فرض خبرها
      await withE2EDb(async () => {
        const [superAdmin, category] = await Promise.all([
          AdminUser.findOne({ role: "SUPER_ADMIN" }).select("_id").lean<{ _id: Types.ObjectId } | null>(),
          NewsCategory.findOne({ slug: "education" }).select("_id").lean<{ _id: Types.ObjectId } | null>(),
        ]);
        expect(superAdmin).toBeTruthy();
        expect(category).toBeTruthy();
        const content = "متن کامل خبر آزمایشی بدون تصویر برای بررسی تصویر پیش‌فرض نمای سایت در صفحه خبر.";
        await News.create({
          title: newsTitle,
          slug: newsSlug,
          excerpt: "خلاصه خبر آزمایشی بدون تصویر برای بررسی تصویر پیش‌فرض نمای سایت.",
          content,
          contentText: content,
          contentFormat: "plain",
          image: null,
          imageMediaId: null,
          publisher: "آزمون خودکار",
          status: "PUBLISHED",
          isFeatured: false,
          publishedAt: new Date(Date.now() - 3600_000),
          deletedAt: null,
          categoryId: category!._id,
          authorId: superAdmin!._id,
          updatedById: superAdmin!._id,
        });
      });

      await page.goto("/admin/appearance");
      await page.waitForLoadState("networkidle");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("نمای سایت");
      await expect(page.locator("#siteName")).toHaveValue("دانشگاه ملی مهارت");

      // اعتبارسنجی سمت کاربر: نام خالی و نام حاوی HTML
      await page.locator("#siteName").fill("");
      await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
      await expect(page.getByText("نام سایت باید دست‌کم ۲ کاراکتر باشد.")).toBeVisible();
      await page.locator("#siteName").fill("<b>نقل</b>");
      await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
      await expect(page.getByText("نام سایت نباید شامل کاراکترهای <، > یا آکولاد باشد.")).toBeVisible();

      await page.locator("#siteName").fill(newSiteName);
      await page.locator('label[for="palette-teal"]').click();
      await expect(page.getByTestId("palette-preview")).toHaveAttribute("data-palette", "teal");

      // پیش‌نمایش نباید تا پیش از ذخیره روی سایت عمومی اعمال شود
      const publicBefore = await context.newPage();
      await publicBefore.goto("/");
      await expect(publicBefore.getByTestId("site-shell")).toHaveAttribute("data-palette", "blueprint");
      await publicBefore.close();

      await chooseFromLibrary(page, "logoMediaId", filename);
      await chooseFromLibrary(page, "heroImageMediaId", filename);
      await chooseFromLibrary(page, "defaultNewsImageMediaId", filename);
      await chooseFromLibrary(page, "section-hero", filename);
      await chooseFromLibrary(page, "section-news", filename);
      await chooseFromLibrary(page, "section-fields", filename);
      await chooseFromLibrary(page, "section-services", filename);

      await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
      await expect(page.getByText("تنظیمات نمای سایت ذخیره شد.").first()).toBeVisible();

      // مقادیر ذخیره‌شده پس از بارگذاری مجدد فرم باقی می‌مانند
      await page.reload();
      await page.waitForLoadState("networkidle");
      await expect(page.locator("#siteName")).toHaveValue(newSiteName);
      await expect(page.locator("#palette-teal")).toBeChecked();
      await expect(page.getByTestId("media-picker-logoMediaId").getByRole("button", { name: /^تغییر تصویر/ })).toBeVisible();

      // اثر روی سایت عمومی: پالت، نام، لوگو، تصاویر بخش‌ها و تصویر پیش‌فرض خبر
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");
      const shell = page.getByTestId("site-shell");
      await expect(shell).toHaveAttribute("data-palette", "teal");
      const brand = await shell.evaluate((el) => getComputedStyle(el).getPropertyValue("--brand").trim().toLowerCase());
      expect(brand).toBe("#0d5e5a");
      await expect(page.getByRole("link", { name: `${newSiteName} — صفحه اصلی` }).first()).toBeVisible();
      await expect(page.getByTestId("site-logo").first()).toHaveAttribute("src", uploadUrl);
      await expect(page.locator("footer")).toContainText(newSiteName);
      await expect(page.getByTestId("hero-image").locator("img")).toHaveAttribute("src", uploadUrl);
      await expect(page.getByTestId("section-image-hero")).toBeVisible();
      await expect(page.getByTestId("section-image-news")).toBeVisible();
      await expect(page.getByTestId("section-image-fields")).toBeVisible();
      await expect(page.getByTestId("section-image-services")).toBeVisible();
      await expect(page.getByTestId("section-image-news").locator("img")).toHaveAttribute("src", uploadUrl);

      await page.goto(`/news/${newsSlug}`);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(newsTitle);
      await expect(page.locator("article img").first()).toHaveAttribute("src", uploadUrl);

      // تصویر استفاده‌شده در نمای سایت در کتابخانه رسانه قابل حذف نیست
      await page.goto(`/admin/media?q=${encodeURIComponent(filename)}`);
      const usedCard = page.getByTestId("media-card").filter({ hasText: filename });
      await expect(usedCard).toHaveCount(1);
      await expect(usedCard).toContainText("در استفاده: ۷ مورد");
      await expect(usedCard.getByRole("button", { name: `حذف تصویر «${filename}»` })).toBeDisabled();

      // ثبت در گزارش فعالیت‌ها با فیلتر «ویرایش تنظیمات»
      await page.goto("/admin/logs?action=SETTINGS_UPDATE");
      const firstRow = page.locator("tbody tr").first();
      await expect(firstRow).toContainText("ویرایش تنظیمات");
      await expect(firstRow).toContainText("تنظیمات سایت");
      await expect(firstRow).toContainText(`ویرایش نمای سایت «${newSiteName}»`);
      await page.getByRole("button", { name: "جزئیات" }).first().click();
      const details = page.getByRole("dialog");
      await expect(details.getByRole("row").filter({ hasText: "siteName" })).toContainText(newSiteName);
      await expect(details.getByRole("row").filter({ hasText: "primaryPalette" })).toContainText("teal");
    } finally {
      await resetAppearanceDefaults();
      await withE2EDb(async () => {
        await News.deleteOne({ slug: newsSlug });
        const media = await MediaAsset.findOne({ originalName: filename })
          .select("_id storageKey")
          .lean<{ _id: Types.ObjectId; storageKey: string } | null>();
        if (media) {
          try {
            await getStorageAdapter().delete(media.storageKey);
          } catch {
            // پاک‌سازی فایل یتیم مانع پایان آزمون نمی‌شود.
          }
          await MediaAsset.deleteOne({ _id: media._id });
        }
      });
    }
  });

  test("مدیر بدون مجوز به نمای سایت دسترسی ندارد", async ({ page }) => {
    await login(page, "e2e-plainadmin", "Plain-Admin-Test-1");
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await page.goto("/admin/appearance");
    await expect(page.getByRole("alert").filter({ hasText: "اجازه مدیریت نمای سایت را ندارید" })).toBeVisible();
    await expect(page.locator("#siteName")).toHaveCount(0);
  });
});

test.describe("پروفایل مدیر", () => {
  test("اعتبارسنجی، رمز فعلی اشتباه، تکراری نبودن و تغییر رمز با ابطال نشست", async ({ page, browser }) => {
    test.skip(!ADMIN.password, "ADMIN_PASSWORD تنظیم نشده است");
    await loginAsAdmin(page);
    await page.goto("/admin/profile");

    // اعتبارسنجی کلاینت
    await page.locator("#username").fill("a!");
    await page.locator("#newPassword").fill("short");
    await page.locator("#confirmPassword").fill("other");
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByText("نام کاربری باید دست‌کم ۳ کاراکتر باشد.")).toBeVisible();
    await expect(page.getByText("رمز عبور باید دست‌کم ۱۰ کاراکتر باشد.")).toBeVisible();
    await expect(page.getByText("برای تأیید تغییرات، رمز عبور فعلی را وارد کنید.")).toBeVisible();
    await expect(page.getByText("تکرار رمز عبور با رمز جدید یکسان نیست.")).toBeVisible();

    // رمز فعلی اشتباه (سمت سرور)، مقادیر فرم حفظ می‌شود
    await page.locator("#username").fill(ADMIN.username);
    await page.locator("#newPassword").fill("");
    await page.locator("#confirmPassword").fill("");
    await page.locator("#currentPassword").fill("not-the-password-1");
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByText("رمز عبور فعلی درست نیست.")).toBeVisible();
    await expect(page.locator("#username")).toHaveValue(ADMIN.username);

    // تغییر ایمیل
    const newEmail = `changed-${Date.now()}@example.com`;
    await page.locator("#email").fill(newEmail);
    await page.locator("#currentPassword").fill(ADMIN.password);
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByRole("status").filter({ hasText: "ذخیره شد" }).first()).toBeVisible();
    await page.reload();
    await expect(page.locator("#email")).toHaveValue(newEmail);

    // بازگرداندن ایمیل
    await page.locator("#email").fill(ADMIN.email);
    await page.locator("#currentPassword").fill(ADMIN.password);
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByRole("status").filter({ hasText: "ذخیره شد" }).first()).toBeVisible();

    // نشست دوم باید با تغییر رمز باطل شود
    const ctx2 = await browser.newContext();
    const page2 = await ctx2.newPage();
    await loginAsAdmin(page2);

    const tempPassword = `Temp-${Date.now()}-pass9`;
    await page.reload();
    await page.locator("#newPassword").fill(tempPassword);
    await page.locator("#confirmPassword").fill(tempPassword);
    await page.locator("#currentPassword").fill(ADMIN.password);
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/login\?changed=1/);
    await expect(page.getByText("رمز عبور تغییر کرد")).toBeVisible();

    await page2.goto("/admin/news");
    await expect(page2).toHaveURL(/\/admin\/login/);
    await ctx2.close();

    // رمز قدیمی دیگر کار نمی‌کند؛ رمز جدید کار می‌کند
    await login(page, ADMIN.username, ADMIN.password);
    await expect(page.getByRole("alert").filter({ hasText: "درست نیست" })).toBeVisible();
    await login(page, ADMIN.username, tempPassword);
    await expect(page).toHaveURL(/\/admin\/dashboard/);

    // بازگرداندن رمز اصلی
    await page.goto("/admin/profile");
    await page.locator("#newPassword").fill(ADMIN.password);
    await page.locator("#confirmPassword").fill(ADMIN.password);
    await page.locator("#currentPassword").fill(tempPassword);
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/login\?changed=1/);
    await login(page);
    await expect(page).toHaveURL(/\/admin\/dashboard/);
  });
});

test.describe("مدیریت کاربران", () => {
  const createdUsername = "e2e-user-created";
  const createdEmail = "e2e-user-created@example.com";
  const createPassword = "Create-Password-1";
  const resetPassword = "Reset-Password-1";
  const finalPassword = "Changed-Password-2";

  test("ایجاد کاربر از فرم و نمایان شدن در فهرست", async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/users/new");
    await page.waitForLoadState("networkidle");
    await page.locator("#username").fill(createdUsername);
    await page.locator("#email").fill(createdEmail);
    await page.locator("#password").fill(createPassword);
    await page.getByRole("button", { name: "ایجاد کاربر" }).click();
    await expect(page).toHaveURL(/\/admin\/users$/);
    const row = page.locator("tbody tr").filter({ hasText: createdUsername });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("نویسنده");
    await expect(row).toContainText("تغییر رمز الزامی");
  });

  test("ویرایش نقش و بازنشانی رمز عبور با ثبت لاگ", async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/users");
    await page.locator("tbody tr").filter({ hasText: createdUsername }).getByRole("link", { name: "ویرایش" }).click();
    await page.waitForLoadState("networkidle");
    await expect(page.locator("#role")).toHaveValue("AUTHOR");
    await page.locator("#role").selectOption("EDITOR");
    await page.locator("#newPassword").fill(resetPassword);
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/users$/);
    await expect(page.locator("tbody tr").filter({ hasText: createdUsername })).toContainText("ویرایشگر");

    // جدیدترین رکورد لاگ: ویرایش کاربر + بازنشانی رمز عبور
    await page.goto("/admin/logs");
    await expect(page.locator("tbody tr").first()).toContainText("ویرایش کاربر");
  });

  test("ورود با رمز بازنشانی‌شده و الزام تغییر رمز", async ({ page }) => {
    await login(page, createdUsername, createPassword);
    await expect(page.getByRole("alert").filter({ hasText: "درست نیست" })).toBeVisible();
    await login(page, createdUsername, resetPassword);
    await expect(page).toHaveURL(/\/admin\/profile/);
    await expect(page.getByRole("alert").filter({ hasText: "رمز عبور" })).toBeVisible();

    // تا تعیین رمز جدید، سایر صفحات پنل باز نمی‌شوند
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/admin\/profile/);

    await page.locator("#currentPassword").fill(resetPassword);
    await page.locator("#newPassword").fill(finalPassword);
    await page.locator("#confirmPassword").fill(finalPassword);
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/login\?changed=1/);

    await login(page, createdUsername, finalPassword);
    await expect(page).toHaveURL(/\/admin\/dashboard/);
  });

  test("مدیر بدون مجوز «مدیریت کاربران» از ماژول رد می‌شود", async ({ page }) => {
    await login(page, "e2e-plainadmin", "Plain-Admin-Test-1");
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await page.goto("/admin/users");
    await expect(page.getByRole("alert").filter({ hasText: "اجازه مدیریت کاربران را ندارید" })).toBeVisible();
    await page.goto("/admin/users/new");
    await expect(page.getByRole("alert").filter({ hasText: "اجازه ایجاد کاربر" })).toBeVisible();
  });

  test("حساب مدیر ارشد محافظت‌شده است: بدون ویرایش و صفحه ۴۰۴", async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/users");
    const superRow = page.locator("tbody tr").filter({ hasText: "مدیر ارشد" });
    await expect(superRow).toHaveCount(1);
    await expect(superRow).toContainText("حساب محافظت‌شده");
    await expect(superRow.getByRole("link", { name: "ویرایش" })).toHaveCount(0);

    const superId = await withE2EDb(async () => {
      const doc = await AdminUser.findOne({ role: "SUPER_ADMIN" }).select("_id").lean<{ _id: Types.ObjectId } | null>();
      expect(doc, "حساب مدیر ارشد در دیتابیس تست وجود دارد").toBeTruthy();
      return doc!._id.toString();
    });
    const res = await page.goto(`/admin/users/${superId}`);
    // صفحات پنل به‌دلیل loading.tsx استریم می‌شوند؛ وضعیت 200 می‌ماند ولی UIِ not-found با متای noindex
    // رندر می‌شود و فرم ویرایش هرگز نمایش داده نمی‌شود (رفتار استاندارد Next.js برای استریم — مانند news/[id]).
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "صفحه‌ای که دنبالش بودید پیدا نشد" })).toBeVisible();
    await expect(page.getByRole("form")).toHaveCount(0);
    // دو لایه noindex فعال‌اند: robots خودِ layout پنل + متای noindex که Next برای notFound تزریق می‌کند؛
    // asserted فقط کافی است پاسخ با متای robots=noindex علامت‌گذاری شده باشد.
    await expect(page.locator('meta[name="robots"][content="noindex"]').first()).toHaveCount(1);
  });
});
