# معماری پروژه — وب‌سایت دانشگاه ملی مهارت (نسخه ۲)

این سند وضعیت واقعی کد را توصیف می‌کند (بررسی‌شده در تاریخ ۲۰۲۶‑۱۲‑۲۵)، نه آرزوهای طراحی.

## پشته تکنولوژی

- **Next.js 16 (App Router)** + **TypeScript** (strict) + **Tailwind CSS 4** + **React 19**
- **MongoDB Community 9 standalone** (`127.0.0.1:27017`) با **Mongoose 9** — بدون Prisma، بدون Replica Set
- **Auth.js 5 (next-auth)** با نشست‌های JWT + نسخه توکن (`tokenVersion`)
- **Server Actions** برای تمام عملیات بنویس (CRUD)؛ API routes فقط برای media و nextauth
- آزمون‌ها: **Vitest** (unit/integration) + **Playwright** (E2E)
- فونت **Vazirmatn** لوکال؛ UI فارسی/RTL؛ خروجی ترمینال اسکریپت‌ها انگلیسی

## لایه‌ها

```
src/app/(public)/…          صفحات عمومی (خانه، اخبار، جزئیات خبر، حوزه‌ها)
src/app/admin/login         ورود مدیر (مستقل از پنل)
src/app/admin/(panel)/…     پنل مدیریت (داشبورد، اخبار، گزارش‌ها، پروفایل)
src/app/api/media/…         سرو تصویرهای ذخیره‌شده (/api/media/images/<uuid>.<ext>)
src/app/api/auth/[...nextauth]  مسیر Auth.js

src/components/layout/…     هدر/فوتر/ناوبری عمومی
src/components/home|news/…  اجزای عمومی
src/components/admin/…      اجزای پنل (sidebar، forms، audit labels)
src/components/ui/…         button, form, misc, modal, pagination, toaster

src/models/…                مدل‌های Mongoose: AdminUser, News, NewsCategory,
                            Announcement, Event, EducationCategory, QuickLink,
                            SiteSettings, MediaAsset, Notification, AuditLog, LoginAttempt
src/lib/db/                 اتصال mongoose (singleton + DemoModeDatabaseError)، indexes
src/lib/env.ts              حالت local/demo + گارد دیتابیس تست (_test)
src/lib/auth/               session.ts (getAdmin/requireAdmin), permissions.ts
                            (نقش‌ها/مجوزها/مالکیت), password-core (argon2), rate-limit
src/lib/actions/            Server Actions: auth.actions, news.actions, profile.actions
src/lib/news/               workflow.ts (وضعیت‌ها و قوانین گردش خبر)
src/lib/audit/              engine — AuditLog به‌عنوان Pending Audit + runAuditedWrite + recovery
src/lib/storage/            آداپتور ذخیره‌سازی محلی (magic-bytes، 5MB، UUID، storage/uploads)
src/lib/validations/        schemaهای zod برای ورودی‌ها
src/services/               کوئری‌ها: news.service, admin-news.service, logs.service
scripts/                    setup.ts, doctor.ts, seed.ts + scripts/lib (خروجی انگلیسی)
tests/unit|integration|e2e  آزمون‌ها؛ E2E با دیتابیس tvu_website_v2_e2e_test
```

## تصمیم‌های کلیدی احراز هویت/امنیت

- ورود: `loginAction` → چک رمز (argon2) + rate limit + `LoginAttempt`؛ پاسخ شامل `mustChangePassword`.
- `getAdmin`: بررسی active بودن + تطابق `tokenVersion` با JWT. تغییر رمز `tokenVersion` را افزایش می‌دهد → نشست‌های قبلی باطل می‌شوند.
- نقش‌ها: `SUPER_ADMIN`، `ADMIN`، `EDITOR`، `AUTHOR`. ایندکس یکتای جزئی `uniq_super_admin` تضمین می‌کند فقط یک SUPER_ADMIN وجود دارد.
- `getEffectivePermissions`: SUPER_ADMIN همه مجوزها؛ ADMIN فقط مجوزهای اعطایی از `ASSIGNABLE_PERMISSIONS` (بدون `MANAGE_APPEARANCE`)؛ EDITOR/AUTHOR هیچ مجوز سراسری (فقط مالکیت/گردش).
- `AuditLog`: محافظت «append-only» در سطح application با pre-hookهای Mongoose — **immutability واقعی در سطح دیتابیس نیست** (باید در Phase 7 صادقانه مستند شود).
- `src/proxy.ts` فقط وجود کوکی را چک می‌کند؛ احراز واقعی سمت سرور است.

## ذخیره‌سازی media

- `LocalStorageAdapter` در `storage/uploads` (خارج از `public`)؛ اعتبارسنجی magic-bytes برای JPG/PNG/WebP؛ حداکثر 5MB؛ نام UUID؛ سرو از `/api/media/images/<uuid>.<ext>` با `nosniff`؛ محافظ path traversal.

## سیستم طراحی (Phase 2 — انجام شده)

- توکن‌های CSS در `src/app/globals.css`: کاغذ گرم/سرمه‌ای/سبزآبی/طلایی + پالت‌های dark؛ کلاس‌های کمکی (`bg-paper`, `bg-surface`, `bg-console`, `text-console-fg`, `bg-blueprint-fine`, `rounded-[var(--radius-card)]` …) که پنل قدیمی هنوز استفاده می‌کند.
- انیمیشن‌ها CSS-only؛ `prefers-reduced-motion` محترم؛ تم با `next-themes`.

## دیتابیس و اسکریپت‌ها

- `.env.local` فقط با `@next/env` خوانده می‌شود؛ هرگز بازنویسی نمی‌شود.
- `npm run setup`: ساخت `.env.local` در صورت نبود + پوشه storage + indexes + ساخت SUPER_ADMIN یگانه + تضمین سند SiteSettings.
- `npm run doctor`: فقط بررسی (محیط/اتصال/indexها/مدیر ارشد/دسترسی storage).
- `npm run db:seed`: فقط موارد غایب را می‌سازد؛ داده موجود را دست نمی‌زند.
- تست‌ها فقط دیتابیس‌های با پسوند `_test` را می‌پذیرند (گارد در `env.ts` و تنظیمات vitest/playwright).

## حالت demo (Phase 6 — هنوز پیاده نشده)

- `APP_MODE=demo` فعلاً فقط در `env.ts` وجود دارد: `getMongoUri()` در demo مسدود است و `connectDB` خطای `DemoModeDatabaseError` می‌دهد. پیاده‌سازی کامل (fixtures قطعی، داشبورد read-only، مسدودسازی همه mutationها، بیلد Vercel بدون MONGODB_URI) هنوز انجام نشده است.