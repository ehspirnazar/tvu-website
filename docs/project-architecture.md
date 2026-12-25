# معماری پروژه — وب‌سایت دانشگاه ملی مهارت (نسخه ۲)

این سند وضعیت واقعی کد را توصیف می‌کند (بررسی‌شده در تاریخ ۲۰۲۶‑۱۲‑۲۶)، نه آرزوهای طراحی.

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
src/lib/demo/               guard (DEMO_READ_ONLY) + fixtures قطعی حالت demo
src/lib/storage/            آداپتور ذخیره‌سازی محلی (magic-bytes، 5MB، UUID، storage/uploads)
src/lib/validations/        schemaهای zod برای ورودی‌ها
src/services/               کوئری‌ها: news.service, admin-news.service, logs.service
scripts/                    setup.ts, doctor.ts, seed.ts, run-demo-e2e.mjs + scripts/lib (خروجی انگلیسی)
tests/unit|integration|e2e  آزمون‌ها؛ E2E با دیتابیس tvu_website_v2_e2e_test
tests/e2e-demo              E2E حالت demo بدون هیچ دیتابیس (playwright.demo.config.ts)
```

## تصمیم‌های کلیدی احراز هویت/امنیت

- ورود: `loginAction` → چک رمز (argon2) + rate limit + `LoginAttempt`؛ پاسخ شامل `mustChangePassword`.
- `getAdmin`: بررسی active بودن + تطابق `tokenVersion` با JWT. تغییر رمز `tokenVersion` را افزایش می‌دهد → نشست‌های قبلی باطل می‌شوند.
- نقش‌ها: `SUPER_ADMIN`، `ADMIN`، `EDITOR`، `AUTHOR`. ایندکس یکتای جزئی `uniq_super_admin` تضمین می‌کند فقط یک SUPER_ADMIN وجود دارد.
- `getEffectivePermissions`: SUPER_ADMIN همه مجوزها؛ ADMIN فقط مجوزهای اعطایی از `ASSIGNABLE_PERMISSIONS` (بدون `MANAGE_APPEARANCE`)؛ EDITOR/AUTHOR هیچ مجوز سراسری (فقط مالکیت/گردش).
- `AuditLog`: محافظت «append-only» فقط در سطح application با pre-hookهای Mongoose (`AuditLogImmutableError`) — **immutability واقعی در سطح دیتابیس نیست**: MongoDB هیچ نقش/مجوز collection-level ایجاد نمی‌کند و دسترسی مستقیم (`mongosh`/درایور خام/`Model.collection.*`) می‌تواند سند را تغییر دهد یا حذف کند؛ `recoverPendingAudits` نیز زمان‌بند خودکار ندارد. مستندسازی کامل و پیشنهادهای سخت‌سازی در `docs/security.md`.
- `src/proxy.ts` فقط وجود کوکی را چک می‌کند؛ احراز واقعی سمت سرور است.
- سربرگ‌های امنیتی در `next.config.ts` (`nosniff`، `X-Frame-Options: DENY`، `Referrer-Policy`، `Permissions-Policy`، `COOP`، `poweredByHeader: false` و `Cache-Control: no-store` برای `/admin/*`). CSP سراسری و HSTS در برنامه تنظیم نشده‌اند (CSP فقط روی `/api/media/*`؛ HSTS باید در پراکسی/Vercel تنظیم شود).
- `getClientIp` اولین `X-Forwarded-For` را باور می‌کند؛ در production پراکسی معکوس باید این هدر را بازنویسی/پاک کند.

## ذخیره‌سازی media

- `LocalStorageAdapter` در `storage/uploads` (خارج از `public`)؛ اعتبارسنجی magic-bytes برای JPG/PNG/WebP؛ حداکثر 5MB؛ نام UUID؛ سرو از `/api/media/images/<uuid>.<ext>` با `nosniff`؛ محافظ path traversal.

## سیستم طراحی (Phase 2 — انجام شده)

- توکن‌های CSS در `src/app/globals.css`: کاغذ گرم/سرمه‌ای/سبزآبی/طلایی + پالت‌های dark؛ کلاس‌های کمکی (`bg-paper`, `bg-surface`, `bg-console`, `text-console-fg`, `bg-blueprint-fine`, `rounded-[var(--radius-card)]` …) که پنل قدیمی هنوز استفاده می‌کند.
- انیمیشن‌ها CSS-only؛ `prefers-reduced-motion` محترم (در `tests/e2e/qa.spec.ts` بررسی می‌شود)؛ تم با `next-themes`.
- دسترس‌پذیری: سایت عمومی و پنل هر دو لینک پرش «رفتن به محتوای اصلی» دارند؛ پنل `<main id="admin-main">` دارد و کشوی موبایل `AdminShell` تله فوکوس، بازگردانی فوکوس، Escape و قفل اسکرول بدنه را پیاده می‌کند. ممیزی E2E سبک (alt تصاویر، نام دسترس‌پذیر لینک/دکمه، برچسب کنترل فرم، id یکتا، یک `h1`) بدون axe-core است.
- SEO: canonical صفحه اصلی و صفحات فهرست/جزئیات، `og:url` در جزئیات خبر/اطلاعیه/رویداد، `noindex` برای پنل و metadata «پیدا نشد» حوزه‌ها؛ `NEXT_PUBLIC_SITE_URL` در زمان build درج می‌شود.

## دیتابیس و اسکریپت‌ها

- `.env.local` فقط با `@next/env` خوانده می‌شود؛ هرگز بازنویسی نمی‌شود.
- `npm run setup`: ساخت `.env.local` در صورت نبود + پوشه storage + indexes + ساخت SUPER_ADMIN یگانه + تضمین سند SiteSettings.
- `npm run doctor`: فقط بررسی (محیط/اتصال/indexها/مدیر ارشد/دسترسی storage).
- `npm run db:seed`: فقط موارد غایب را می‌سازد؛ داده موجود را دست نمی‌زند.
- تست‌ها فقط دیتابیس‌های با پسوند `_test` را می‌پذیرند (گارد در `env.ts` و تنظیمات vitest/playwright).

## حالت demo (Phase 6 — پیاده‌سازی‌شده)

- `APP_MODE=demo` در `src/lib/env.ts`: `getMongoUri()` در demo ممنوع است و `connectDB` خطای `DemoModeDatabaseError` می‌دهد؛ `MONGODB_URI` لازم نیست.
- `src/lib/demo/fixtures.ts`: داده‌های نمونه قطعی (۶ خبر شامل ۱ پیش‌نویس، ۴ اطلاعیه شامل ۱ منقضی‌شده، ۴ رویداد شامل ۱ پیش‌نویس، ۴ دسته، ۶ لاگ Audit، مدیر نمایشی `DEMO_ADMIN`) با توابع فیلتر عمومی/انقضا/جست‌وجوی نرمال‌شده فارسی. سرویس‌های `news.service.ts`، `public-announcements.service.ts`، `public-events.service.ts`، `admin-news.service.ts` و `sitemap.ts` در demo بدون DB از fixtureها پاسخ می‌دهند؛ محتوای ثابت حوزه‌ها/خدمات و تنظیمات نمای سایت پیش‌فرض است.
- پنل فقط‌خواندنی: `getAdmin()` در demo هویت مصنوعی `DEMO_ADMIN` (بدون رمز/مجوز) برمی‌گرداند؛ `proxy.ts` مسیرهای `/admin/*` را در demo بدون کوکی عبور می‌دهد؛ `authorize()` در Auth.js در demo فوراً `null` می‌دهد؛ `/admin/login` صفحه اطلاع‌رسانی بدون فرم است. `AdminShell` با `readOnly` بنر/بج نمایش می‌دهد و زنگ اعلان، منوی حساب و خروج را حذف می‌کند؛ داشبورد آمار fixture و میانبرهای عمومی دارد؛ سایر صفحات غیر داشبورد `DemoUnavailable` را پیش از هر سرویس/DB رندر می‌کنند (`/admin/settings` همان «به‌زودی» است).
- مسدودسازی نوشتن: همه اکشن‌های نوشتنی/احراز هویت (`src/lib/actions/*.actions.ts`) پیش از هر تماس با Auth/DB/FS/FormData با `{ ok: false, code: "DEMO_READ_ONLY", message }` رد می‌شوند (خروج به `/admin/login` هدایت و شمارش اعلان `{ count: 0 }` برمی‌گردد). دفاع در عمق: `/api/media/[...key]` در demo ۴۰۴ می‌دهد، `LocalStorageAdapter.save/delete` و `beginPendingAudit`/`writeStandaloneAudit` با `assertNotDemoMode()` مسدودند.
- تست‌ها: `tests/unit/demo.test.ts`، `tests/unit/demo-actions.test.ts` و ۱۵ تست `tests/e2e-demo/demo.spec.ts` (شامل ۲ تست QA Phase 7 برای canonical/OG/alt/لینک پرش و `<main>` پنل demo)؛ `npm run test:e2e:demo` با `playwright.demo.config.ts` و `scripts/run-demo-e2e.mjs` بیلد و تست را با `APP_MODE=demo` و بدون `MONGODB_URI` روی پورت ۳۲۰۰ اجرا می‌کند (پوشه `.next` را بازنویسی می‌کند؛ برای E2E محلی بعدی دوباره `npm run build` لازم است).

## QA نهایی (Phase 7 — انجام شده)

- `tests/e2e/qa.spec.ts` (۶ تست روی build محلی و DB `tvu_website_v2_e2e_test`): سربرگ‌های امنیتی/no-store/حذف `X-Powered-By`؛ canonical/OG/`og:url`/`noindex` پنل؛ کارکرد لینک پرش با کیبورد در سایت و پنل؛ ممیزی سبک a11y در ۶ صفحه عمومی/ورود و ۵ صفحه پنل؛ احترام به `prefers-reduced-motion`.
- مجموع تست‌ها در پایان فاز ۷: ۱۷ فایل / ۱۷۰ تست Vitest، ۵۵ تست Playwright محلی (۴۹ + ۶ QA)، ۱۵ تست Playwright نمایشی (۱۳ + ۲ QA).
- مستندات: `README.md` (فارسی کامل)، `docs/deployment.md` (Vercel demo و VPS local + پشتیبان‌گیری)، `docs/security.md` (کنترل‌های امنیتی، immutability برنامه/دیتابیس، محدودیت‌ها)، همین سند، `docs/implementation-progress.md` و `docs/backup-model-handoff.md`.