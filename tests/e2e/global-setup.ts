import { loadEnvConfig } from "@next/env";
import mongoose, { type Types } from "mongoose";
import { AdminUser, EducationCategory, MediaAsset, News, NewsCategory, Notification, QuickLink, SiteSettings } from "../../src/models";
import { getStorageAdapter } from "../../src/lib/storage";
import { FIELDS } from "../../src/content/fields";
import { SERVICES } from "../../src/content/site";
import { hashPassword } from "../../src/lib/auth/password-core";
import { passwordRule } from "../../src/lib/validations/common";
import { emailRule, usernameRule } from "../../src/lib/validations/profile";

const E2E_URI = process.env.E2E_MONGODB_URI || "mongodb://127.0.0.1:27017/tvu_website_v2_e2e_test";

/** آماده‌سازی دیتابیس مستقل E2E (فقط دیتابیس با پسوند _test). */
export default async function globalSetup(): Promise<void> {
  loadEnvConfig(process.cwd(), false, { info: () => {}, error: (...args: unknown[]) => console.error(...args) });
  const dbName = decodeURIComponent(new URL(E2E_URI).pathname.replace(/^\/+/, ""));
  if (!/_test$/i.test(dbName)) throw new Error(`دیتابیس E2E باید به _test ختم شود؛ مقدار «${dbName}» رد شد.`);

  const username = (process.env.ADMIN_USERNAME ?? "").trim().toLowerCase();
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!usernameRule.safeParse(username).success || !emailRule.safeParse(email).success || !passwordRule.safeParse(password).success) {
    throw new Error("برای اجرای E2E باید ADMIN_USERNAME/ADMIN_EMAIL/ADMIN_PASSWORD معتبر در محیط تنظیم شده باشد.");
  }

  await mongoose.connect(E2E_URI, { bufferCommands: false, serverSelectionTimeoutMS: 5_000 });
  try {
    // فقط ایندکس‌ها ساخته می‌شوند؛ پاک‌سازی هدفمند فقط حساب‌های تستی با پیشوند مشخص را پوشش می‌دهد.
    await Promise.all([
      AdminUser.createIndexes(),
      EducationCategory.createIndexes(),
      NewsCategory.createIndexes(),
      QuickLink.createIndexes(),
      SiteSettings.createIndexes(),
      MediaAsset.createIndexes(),
    ]);

    // پاک‌سازی هدفمند حساب‌ها/محتواهای ساخته‌شده توسط آزمون‌ها تا در اجراهای بعدی تداخل نکنند.
    await AdminUser.deleteMany({ username: { $regex: /^e2e-user-/ } });
    await EducationCategory.deleteMany({ slug: /^e2e-/ });
    await QuickLink.deleteMany({ href: { $regex: /\/e2e-link-/ } });
    const leftoverMedia = await MediaAsset.find({ originalName: /^e2e-/ })
      .select("storageKey")
      .lean<Array<{ storageKey: string }>>();
    for (const media of leftoverMedia) {
      try {
        await getStorageAdapter().delete(media.storageKey);
      } catch {
        // فایل ناموجود یا یتیم مانع ادامه آماده‌سازی آزمون نمی‌شود.
      }
    }
    await MediaAsset.deleteMany({ originalName: /^e2e-/ });

    const passwordHash = await hashPassword(password);
    const superAdmin = await AdminUser.findOne({ role: "SUPER_ADMIN" }).select("_id").lean<{ _id: Types.ObjectId } | null>();
    if (superAdmin) {
      // فقط در دیتابیس تست: بازگرداندن اعتبارنامه شناخته‌شده برای اجرای تکرارپذیر آزمون‌ها.
      await AdminUser.updateOne(
        { _id: superAdmin._id },
        {
          $set: {
            username,
            email,
            passwordHash,
            isActive: true,
            mustChangePassword: false,
            disabledAt: null,
            lastAuditId: null,
            appliedAuditIds: [],
          },
          $setOnInsert: { tokenVersion: 0 },
        },
      );
      await AdminUser.updateOne({ _id: superAdmin._id }, { $set: { tokenVersion: 0 } });
    } else {
      await AdminUser.create({
        username,
        email,
        passwordHash,
        role: "SUPER_ADMIN",
        permissions: [],
        isActive: true,
        mustChangePassword: false,
        tokenVersion: 0,
      });
    }

    // حساب تستی با الزام تغییر رمز در اولین ورود (فقط دیتابیس E2E؛ هر بار با اعتبارنامه شناخته‌شده بازنشانی می‌شود).
    const firstLoginUsername = "e2e-firstlogin";
    await AdminUser.updateOne(
      { username: firstLoginUsername },
      {
        $set: {
          email: "e2e-firstlogin@example.com",
          passwordHash: await hashPassword("First-Login-Test-1"),
          role: "AUTHOR",
          permissions: [],
          isActive: true,
          mustChangePassword: true,
          disabledAt: null,
          lastAuditId: null,
          appliedAuditIds: [],
          tokenVersion: 0,
        },
        $setOnInsert: { username: firstLoginUsername },
      },
      { upsert: true },
    );

    // حساب تستی بدون مجوز مدیریت کاربران (برای آزمون رد دسترسی ماژول کاربران؛ فقط دیتابیس E2E).
    const plainAdminUsername = "e2e-plainadmin";
    await AdminUser.updateOne(
      { username: plainAdminUsername },
      {
        $set: {
          email: "e2e-plainadmin@example.com",
          passwordHash: await hashPassword("Plain-Admin-Test-1"),
          role: "ADMIN",
          permissions: [],
          isActive: true,
          mustChangePassword: false,
          disabledAt: null,
          lastAuditId: null,
          appliedAuditIds: [],
          tokenVersion: 0,
        },
        $setOnInsert: { username: plainAdminUsername },
      },
      { upsert: true },
    );

    // حساب‌های تستی گردش کاری خبر: نویسنده (فقط محتوای خودش، بدون انتشار مستقیم) و ویرایشگر (بررسی/تأیید/رد).
    const workflowUsers = [
      { username: "e2e-author", email: "e2e-author@example.com", password: "Author-Test-Pass-1", role: "AUTHOR" as const },
      { username: "e2e-editor", email: "e2e-editor@example.com", password: "Editor-Test-Pass-1", role: "EDITOR" as const },
    ];
    for (const u of workflowUsers) {
      await AdminUser.updateOne(
        { username: u.username },
        {
          $set: {
            email: u.email,
            passwordHash: await hashPassword(u.password),
            role: u.role,
            permissions: [],
            isActive: true,
            mustChangePassword: false,
            disabledAt: null,
            lastAuditId: null,
            appliedAuditIds: [],
            tokenVersion: 0,
          },
          $setOnInsert: { username: u.username },
        },
        { upsert: true },
      );
    }

    // پاک‌سازی هدفمند اعلان‌های حساب‌های تستی تا شمارش خوانده‌نشده در اجراهای بعدی تکرارپذیر بماند.
    const notificationRecipients = await AdminUser.find({ username: { $in: [username, "e2e-author", "e2e-editor"] } })
      .select("_id")
      .lean<Array<{ _id: Types.ObjectId }>>();
    await Notification.deleteMany({ recipientId: { $in: notificationRecipients.map((u) => u._id) } });

    const categories = [
      { name: "اطلاعیه", slug: "announcement" },
      { name: "رویداد", slug: "event" },
      { name: "آموزش", slug: "education" },
      { name: "فراخوان", slug: "call" },
    ];
    for (const c of categories) {
      await NewsCategory.updateOne({ slug: c.slug }, { $setOnInsert: { ...c, description: null, order: 0, isActive: true } }, { upsert: true });
    }
    // تنظیمات نمای سایت هر بار به پیش‌فرض بازگردانده می‌شود تا آزمون‌های ظاهری در اجراهای بعدی تداخل نکنند.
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
        $setOnInsert: { _id: "site" },
      },
      { upsert: true },
    );

    // داده نمونه حوزه‌های آموزشی و لینک‌های سریع برای آزمون‌های عمومی و مدیریتی (فقط افزودن در صورت نبود).
    for (const [i, f] of FIELDS.entries()) {
      await EducationCategory.updateOne(
        { slug: f.slug },
        {
          $setOnInsert: {
            title: f.title,
            slug: f.slug,
            summary: f.summary,
            description: f.description,
            skills: f.skills,
            icon: f.icon,
            image: null,
            order: (i + 1) * 10,
            isActive: true,
          },
        },
        { upsert: true, setDefaultsOnInsert: true },
      );
    }
    for (const [i, s] of SERVICES.entries()) {
      await QuickLink.updateOne(
        { href: s.href },
        {
          $setOnInsert: {
            title: s.title,
            description: s.description,
            href: s.href,
            host: s.host,
            icon: s.icon,
            order: (i + 1) * 10,
            isActive: true,
            openInNewTab: true,
          },
        },
        { upsert: true, setDefaultsOnInsert: true },
      );
    }

    // داده نمونه مستقل برای آزمون‌های عمومی (فقط در دیتابیس E2E با پسوند _test).
    const [adminDoc, educationCategory] = await Promise.all([
      AdminUser.findOne({ username }).select("_id").lean<{ _id: mongoose.Types.ObjectId } | null>(),
      NewsCategory.findOne({ slug: "education" }).select("_id").lean<{ _id: mongoose.Types.ObjectId } | null>(),
    ]);
    if (!adminDoc || !educationCategory) throw new Error("حساب مدیر یا دسته‌بندی آموزش برای Seed آزمون آماده نشد.");
    const sampleContent =
      "این خبر نمونه صرفاً برای آزمون‌های خودکار عمومی است و از منبع رسمی دانشگاه نیست.\n\n## کارگاه ایمنی\n- تجهیزات حفاظت فردی\n- شناسایی خطرهای کارگاهی\n- کمک‌های اولیه";
    await News.updateOne(
      { slug: "e2e-safety-sample" },
      {
        $setOnInsert: {
          title: "کارگاه آموزشی ایمنی در محیط‌های فنی",
          slug: "e2e-safety-sample",
          excerpt: "اصول ایمنی فردی و استفاده از تجهیزات حفاظتی در این کارگاه نمونه مرور می‌شود.",
          content: sampleContent,
          contentText: sampleContent,
          contentFormat: "plain",
          image: "/images/news-safety.svg",
          publisher: "آزمون خودکار",
          status: "PUBLISHED",
          isFeatured: true,
          publishedAt: new Date(Date.now() - 24 * 3600_000),
          deletedAt: null,
          categoryId: educationCategory._id,
          authorId: adminDoc._id,
          updatedById: adminDoc._id,
        },
      },
      { upsert: true },
    );
  } finally {
    await mongoose.disconnect();
  }
}
