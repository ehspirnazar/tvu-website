# وب‌سایت دانشگاه ملی مهارت — نسخه ۲

پروژه Full-Stack با **Next.js 16 (App Router)**، **TypeScript**، **Tailwind CSS**، **MongoDB Community 9 (Mongoose 9)** و **Auth.js 5**.

> نسخه ۱ (Prisma، Replica Set و پورت 27018) بازنشسته شده است. معماری نسخه ۲ فقط از MongoDB **standalone** روی `127.0.0.1:27017` و دیتابیس `tvu_website_v2` استفاده می‌کند.

## راه‌اندازی سریع

پیش‌نیاز: Node.js 22+ (تست‌شده روی 26.15.1) و سرویس MongoDB Community 9 در حالت standalone روی پورت 27017.

```powershell
npm install
npm run setup
npm run doctor
npm run db:seed   # اختیاری: داده‌های نمونه
npm run dev
```

- `npm run setup` فقط در صورت نبودن `.env.local` آن را می‌سازد (هرگز فایل موجود را بازنویسی نمی‌کند)، پوشه `storage/uploads` را می‌سازد، Indexها را ایجاد می‌کند، حساب یگانه `SUPER_ADMIN` را می‌سازد (از `SUPER_ADMIN_*` یا `ADMIN_*` معتبر یا پرسش تعاملی) و سند `SiteSettings` را تضمین می‌کند.
- `npm run doctor` فقط بررسی می‌کند: محیط، اتصال standalone، Indexها، مدیر ارشد اولیه و دسترسی ذخیره‌سازی.
- `npm run db:seed` قابل تکرار است و تنها موارد غایب را می‌سازد؛ داده‌های موجود را حذف یا بازنویسی نمی‌کند.
- `.env` قدیمی (نسخه ۱) دست‌نخورده باقی می‌ماند؛ متغیرهای نسخه ۲ در `.env.local` قرار می‌گیرند و همه اسکریپت‌ها و Next.js آن‌ها را با `@next/env` بارگذاری می‌کنند.

## حالت اجرا

- `APP_MODE=local` (پیش‌فرض): اتصال به `MONGODB_URI` (باید `mongodb://127.0.0.1:27017/tvu_website_v2` باشد).
- `APP_MODE=demo`: بدون نیاز به `MONGODB_URI`؛ Build و مسیرهای ثابت مستقل از دیتابیس اجرا می‌شوند و تصاویر نمونه در `public/images` سرو می‌شوند. در فاز ۱ جداسازی معماری و استقلال Build تضمین شده است؛ پیاده‌سازی کامل حالت Demo در فاز ۶ انجام می‌شود.

## معماری

- `src/models/*`: مدل‌های Mongoose: `AdminUser`، `News`، `NewsCategory`، `Announcement`، `Event`، `EducationCategory`، `QuickLink`، `SiteSettings`، `AuditLog`، `Notification`، `MediaAsset`، `LoginAttempt`.
- `src/lib/db/mongoose.ts`: اتصال Singleton و Lazy با `bufferCommands:false` و خطای صریح در حالت demo.
- `src/lib/auth/permissions.ts`: نقش‌های `SUPER_ADMIN` / `ADMIN` / `EDITOR` / `AUTHOR` و ماتریس مجوزها:
  - فقط `SUPER_ADMIN` می‌تواند محتوای دیگران را ویرایش یا حذف کند.
  - `ADMIN` بدون مجوز بخش یا روی محتوای دیگران اختیار ویرایش/حذف ندارد.
  - `EDITOR` محتوا را بررسی/تأیید/رد می‌کند و متن دیگران را تغییر نمی‌دهد.
  - `AUTHOR` فقط محتوای خودش را مدیریت می‌کند و نمی‌تواند مستقیماً منتشر کند.
  - تنها یک `SUPER_ADMIN` مجاز است (ایندکس یکتای جزئی `uniq_super_admin`) و غیرفعال/حذف آن مسدود است.
- `src/lib/audit/*`: موتور AuditLog با الگوی Pending → Apply → Commit؛ هر عملیات یک `auditId` یکتا دارد که در سند تغییر‌یافته (`lastAuditId` / `appliedAuditIds`) ثبت می‌شود. بازیابی لاگ‌های `PENDING` فقط بر اساس همین `auditId` تصمیم می‌گیرد. فیلدهای حساس (`passwordHash`، توکن، نشست و ...) پیش از ذخیره حذف می‌شوند. `AuditLog` در سطح مدل فقط‌افزودنی است.
- `src/lib/storage/*` و `src/app/api/media/[...key]/route.ts`: آداپتور ذخیره‌سازی محلی در `storage/uploads` (خارج از `public` و ignored در Git)، اعتبارسنجی Magic Bytes (JPEG/PNG/WebP)، سقف ۵ مگابایت، نام تصادفی، محافظت کامل از Path Traversal و سرویس‌دهی امن با `nosniff` و Cache-Control.
- `src/lib/news/workflow.ts`: جریان `DRAFT → PENDING_REVIEW → PUBLISHED | REJECTED` با اقدام‌های بررسی/تأیید/رد/درخواست اصلاح.

## اسکریپت‌ها

| دستور | توضیح |
| --- | --- |
| `npm run dev` | اجرای سرور توسعه |
| `npm run build` | Build تولیدی |
| `npm run lint` | ESLint |
| `npm run typecheck` | بررسی TypeScript |
| `npm test` | آزمون‌های واحد و یکپارچه روی دیتابیس تست مستقل `tvu_website_v2_test` |
| `npm run test:e2e` | آزمون‌های Playwright روی دیتابیس `tvu_website_v2_e2e_test` |
| `npm run setup` | راه‌اندازی اولیه ایمن و قابل تکرار |
| `npm run doctor` | بررسی سلامت محیط و دیتابیس (فقط‌خواندنی) |
| `npm run db:seed` | درج ایمن و قابل تکرار داده‌های نمونه |

## متغیرهای محیطی

نمونه کامل در `.env.example`. متغیرهای اصلی: `APP_MODE`، `MONGODB_URI`، `AUTH_SECRET`، `AUTH_URL`، `AUTH_TRUST_HOST`، `NEXT_PUBLIC_SITE_URL`، `MEDIA_STORAGE_DIR` و اختیاری `SUPER_ADMIN_USERNAME` / `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`.

## نکات فاز ۱

- داده‌های نمونه خبر در `db:seed` صرفاً برای نمایش اولیه هستند و از منبع رسمی دانشگاه نیستند.
- تغییر رمز عبور در پروفایل `tokenVersion` را افزایش می‌دهد و همه نشست‌ها را باطل می‌کند.
- جلوگیری سطح دیتابیس برای ویرایش `AuditLog` (نقش MongoDB) در نسخه ۲ وجود ندارد؛ غیرقابل‌ویرایش بودن در سطح مدل Mongoose و سرویس اعمال می‌شود.
- UI گردش کار بررسی/رد، پنل کاربران، کتابخانه رسانه و ظاهر سایت در فازهای بعدی اضافه می‌شوند.
