# وب‌سایت دانشگاه ملی مهارت — نسخه ۲

پروژه Full-Stack با **Next.js 16 (App Router)**، **TypeScript (strict)**، **Tailwind CSS 4**، **MongoDB Community 9 (Mongoose 9)** و **Auth.js 5**؛ رابط کاربری فارسی/RTL با فونت محلی Vazirmatn.

> نسخه ۱ (Prisma، Replica Set و پورت 27018) بازنشسته شده است. معماری نسخه ۲ فقط از MongoDB **standalone** روی `127.0.0.1:27017` و دیتابیس `tvu_website_v2` استفاده می‌کند. حالت `demo` اصلاً به MongoDB متصل نمی‌شود.

## امکانات

- **سایت عمومی:** صفحه اصلی، فهرست/جزئیات اخبار با جست‌وجو، فیلتر دسته و صفحه‌بندی، فهرست/جزئیات اطلاعیه‌ها (با احترام به `expiresAt` و سنجاق‌شدن)، فهرست/جزئیات رویدادها، صفحات حوزه‌های آموزشی، sitemap/robots، Dark Mode، ناوبری موبایل با تله فوکوس، لینک پرش به محتوا و `prefers-reduced-motion`.
- **پنل مدیریت:** داشبورد، مدیریت اخبار/اطلاعیه‌ها/رویدادها با گردش کار `DRAFT → PENDING_REVIEW → PUBLISHED | REJECTED` و یادداشت بررسی اجباری، دسته‌بندی‌ها و حوزه‌های آموزشی، لینک‌های سریع، کتابخانه رسانه (آپلود تصویر با بررسی Magic Bytes، پیش‌نمایش و محافظ حذف)، کاربران و نقش‌ها، اعلان‌ها، گزارش فعالیت‌ها (AuditLog)، نمای سایت (پالت/لوگو/تصاویر بخش‌ها) و پروفایل/تغییر رمز.
- **نقش‌ها:** `SUPER_ADMIN` (یگانه)، `ADMIN` (فقط مجوزهای اعطایی؛ بدون `MANAGE_APPEARANCE`)، `EDITOR` (بررسی/تأیید/رد، بدون تغییر متن دیگران)، `AUTHOR` (فقط محتوای خودش، بدون انتشار مستقیم).
- **حالت نمایشی (Demo):** کل سایت عمومی با داده‌های نمونه قطعی و پنل فقط‌خواندنی بدون دیتابیس؛ همه عملیات نوشتنی سمت سرور با پاسخ یکنواخت `DEMO_READ_ONLY` مسدود می‌شوند.

## پیش‌نیازها

- Node.js **22.12+** (تست‌شده روی 26.15.1)
- MongoDB Community **9** در حالت standalone روی `127.0.0.1:27017` (برای حالت `local` و آزمون‌ها)
- برای آزمون‌های E2E: Chrome/Chromium (یا نصب Playwright) — می‌توانید مسیر مرورگر را با `PLAYWRIGHT_CHROMIUM_PATH` بدهید.

## راه‌اندازی سریع (حالت local)

```powershell
npm install
npm run setup
npm run doctor
npm run db:seed   # اختیاری: داده‌های نمونه
npm run dev
```

- `npm run setup` فقط در صورت نبودن `.env.local` آن را می‌سازد (هرگز فایل موجود را بازنویسی نمی‌کند)، پوشه `storage/uploads` را می‌سازد، Indexها را ایجاد می‌کند، حساب یگانه `SUPER_ADMIN` را می‌سازد (از `SUPER_ADMIN_*` یا `ADMIN_*` معتبر یا پرسش تعاملی) و سند `SiteSettings` را تضمین می‌کند.
- `npm run doctor` فقط بررسی می‌کند: محیط، اتصال standalone، Indexها، مدیر ارشد اولیه و دسترسی ذخیره‌سازی.
- `npm run db:seed` قابل تکرار است و تنها موارد غایب را می‌سازد؛ داده‌های موجود را حذف یا بازنویسی نمی‌کند. داده‌های نمونه خبر صرفاً نمایشی هستند و از منبع رسمی دانشگاه نیستند.
- `.env` قدیمی (نسخه ۱) دست‌نخورده باقی می‌ماند؛ متغیرهای نسخه ۲ در `.env.local` قرار می‌گیرند و همه اسکریپت‌ها و Next.js آن‌ها را با `@next/env` بارگذاری می‌کنند. `.env` و `.env.local` در Git ignore هستند.
- پس از ورود با `SUPER_ADMIN`، در صورت نیاز رمز را از مسیر «پروفایل من» تغییر دهید؛ تغییر رمز `tokenVersion` را افزایش می‌دهد و همه نشست‌های قبلی را باطل می‌کند.

## حالت‌های اجرا

| ویژگی | `APP_MODE=local` (پیش‌فرض) | `APP_MODE=demo` |
| --- | --- | --- |
| پایگاه داده | MongoDB standalone محلی (`tvu_website_v2`) | بدون اتصال؛ `MONGODB_URI` لازم نیست |
| محتوای عمومی | از دیتابیس | fixtureهای قطعی در `src/lib/demo/fixtures.ts` (بدون پیش‌نویس/منقضی) |
| پنل مدیریت | کامل با ورود مدیر | فقط‌خواندنی و بدون ورود؛ بنر و بج Demo |
| عملیات نوشتنی | فعال با مجوز/Audit | همه اکشن‌ها با `{ ok:false, code:"DEMO_READ_ONLY" }` رد می‌شوند |
| ذخیره‌سازی رسانه | `storage/uploads` | غیرفعال؛ `/api/media/*` همیشه ۴۰۴ |

- در `demo`، صفحه `/admin/login` فرم ورود ندارد و `authorize()` در Auth.js فوراً `null` برمی‌گرداند؛ داشبورد آمار نمونه نشان می‌دهد و ۲۳ مسیر غیر داشبورد پنل پیش از هر سرویس/دیتابیس پیام مشترک «فقط‌خواندنی» (`DemoUnavailable`) را رندر می‌کنند. `/admin/settings` همان صفحه «به‌زودی» است.
- `demo` برای Vercel و نمایش بدون دیتابیس ساخته شده است؛ بخش «استقرار» و `docs/deployment.md` را ببینید.

## متغیرهای محیطی

نمونه کامل در `.env.example`:

| متغیر | پیش‌فرض/الزام | توضیح |
| --- | --- | --- |
| `APP_MODE` | `local` | فقط `local` یا `demo`؛ مقدار نامعتبر خطای `APP_MODE_INVALID` می‌دهد. |
| `MONGODB_URI` | در `local` الزامی | باید `mongodb://127.0.0.1:27017/tvu_website_v2` باشد (اسکریپت‌ها این را سخت‌گیرانه بررسی می‌کنند). در `demo` نادیده گرفته می‌شود. |
| `AUTH_SECRET` | در `local` و مسیر Auth.js الزامی | `npm run setup` در ساخت اولیه `.env.local` مقدار تصادفی می‌سازد. |
| `AUTH_URL` | `http://localhost:3000` | نشانی کامل برنامه برای Auth.js (در production دامنه واقعی با https). |
| `AUTH_TRUST_HOST` | `true` | اعتماد به هدر Host پشت پراکسی معکوس/Vercel. |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | مبنای canonical، Open Graph، sitemap و robots. **در زمان build درج می‌شود**؛ تغییر آن نیازمند build مجدد است. |
| `MEDIA_STORAGE_DIR` | `./storage/uploads` | مسیر ذخیره‌سازی محلی رسانه (خارج از `public`). |
| `SUPER_ADMIN_USERNAME` / `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` | اختیاری | فقط در ساخت اولیه توسط `setup`/`seed`؛ اگر `SUPER_ADMIN` وجود داشته باشد نادیده گرفته می‌شوند. |

## اسکریپت‌ها

| دستور | توضیح |
| --- | --- |
| `npm run dev` | اجرای سرور توسعه |
| `npm run build` | Build تولیدی (در حالت `demo` بدون `MONGODB_URI` هم موفق است) |
| `npm run start` | اجرای خروجی Build |
| `npm run lint` | ESLint |
| `npm run typecheck` | بررسی TypeScript (`tsc --noEmit`) |
| `npm test` | آزمون‌های واحد/یکپارچه (Vitest) روی دیتابیس تست مستقل `tvu_website_v2_test` |
| `npm run test:e2e` | آزمون‌های Playwright روی دیتابیس `tvu_website_v2_e2e_test` (نیازمند build محلی و MongoDB) |
| `npm run test:e2e:demo` | Build و E2E حالت `demo` بدون دیتابیس روی پورت ۳۲۰۰ (بدون خواندن `.env.local`/`.env`) |
| `npm run setup` | راه‌اندازی اولیه ایمن و قابل تکرار |
| `npm run doctor` | بررسی سلامت محیط و دیتابیس (فقط‌خواندنی) |
| `npm run db:seed` | درج ایمن و قابل تکرار داده‌های نمونه |

## آزمون‌ها

- **`npm test`:** Vitest فقط دیتابیس‌های با پسوند `_test` را می‌پذیرد (`APP_MODE=local` و `MONGODB_URI` تست در `vitest.config.mts` تنظیم می‌شود). ۱۷ فایل / ۱۷۰ تست شامل fixtureها و امنیت demo، رد یکنواخت ۲۸ اکشن، Audit/Storage/Media، rich text، handoff و ... .
- **`npm run test:e2e`:** ابتدا `npm run build` با محیط محلی اجرا شود؛ Playwright روی پورت ۳۱۰۰ و دیتابیس `tvu_website_v2_e2e_test` اجرا می‌شود. `globalSetup` حساب مدیر تست را از `ADMIN_USERNAME`/`ADMIN_EMAIL`/`ADMIN_PASSWORD` (در `.env.local`) می‌سازد و داده‌های `e2e-*` را پاک می‌کند. این مجموعه شامل ۴۹ تست قبلی + ۶ تست QA (`tests/e2e/qa.spec.ts`: سربرگ‌های امنیتی، canonical/OG/noindex، لینک پرش، ممیزی سبک دسترس‌پذیری و `prefers-reduced-motion`) است.
- **`npm run test:e2e:demo`:** `scripts/run-demo-e2e.mjs` ابتدا با `APP_MODE=demo` و بدون `MONGODB_URI` بیلد می‌گیرد و سپس ۱۵ تست Playwright را روی پورت ۳۲۰۰ اجرا می‌کند. **توجه:** این دستور پوشه `.next` را با خروجی demo بازنویسی می‌کند؛ برای اجرای E2E محلی یا `npm start` بعدی دوباره `npm run build` با محیط عادی اجرا کنید.

آخرین راستی‌آزمایی کامل (۲۰۲۶‑۱۲‑۲۶): `typecheck` ✅، `lint` ✅، `npm test` ✅ (۱۷ فایل / ۱۷۰ تست)، `npm run build` ✅، `npm run test:e2e` ✅ (۵۵ تست)، بیلد demo بدون `MONGODB_URI` ✅، `npm run test:e2e:demo` ✅ (۱۵ تست)، `npm audit --omit=dev` ✅ (۰ آسیب‌پذیری).

## معماری و ساختار

```
src/app/(public)/…           صفحات عمومی (خانه، اخبار، اطلاعیه‌ها، رویدادها، حوزه‌ها)
src/app/admin/login          ورود مدیر (مستقل از پنل؛ در demo صفحه اطلاع‌رسانی)
src/app/admin/(panel)/…      پنل مدیریت
src/app/api/media/…          سرو امن تصویرهای ذخیره‌شده
src/app/api/auth/[...nextauth]  مسیر Auth.js
src/models/…                 مدل‌های Mongoose (خبر، اطلاعیه، رویداد، دسته، لینک، تنظیمات، رسانه، کاربر، اعلان، AuditLog، LoginAttempt)
src/lib/…                    env، db، auth، audit، demo، storage، validations، news/workflow، content/rich-text
src/services/…               کوئری‌ها (عمومی، پنل، اعلان‌ها، گزارش‌ها، کاربران)
src/components/…             اجزای عمومی، پنل و UI
scripts/…                    setup، doctor، seed، run-demo-e2e + کتابخانه مشترک (خروجی انگلیسی)
tests/…                      unit، integration، e2e، e2e-demo
```

- **AuditLog:** الگوی Pending → Apply → Commit با `auditId` یکتا که در سند تغییر‌یافته (`lastAuditId`/`appliedAuditIds`) ثبت می‌شود؛ فیلدهای حساس پیش از ذخیره حذف می‌شوند. تابع `recoverPendingAudits` برای بازیابی لاگ‌های `PENDING` پیاده و تست شده است.
- **رسانه:** آداپتور محلی در `storage/uploads` (خارج از `public` و Git-ignored)، سقف ۵ مگابایت، UUID، بررسی Magic Bytes برای JPEG/PNG/WebP، محافظ Path Traversal و سرویس‌دهی با `nosniff` و `Cache-Control`.
- **مستندات معماری:** `docs/project-architecture.md` · **ممیزی امنیت و immutability:** `docs/security.md` · **استقرار:** `docs/deployment.md` · **پیشرفت/تحویل:** `docs/implementation-progress.md` و `docs/backup-model-handoff.md`.

## استقرار

- **Vercel (حالت demo — پشتیبانی‌شده):** `APP_MODE=demo`، `AUTH_SECRET`، `AUTH_URL`، `AUTH_TRUST_HOST=true` و `NEXT_PUBLIC_SITE_URL` (دامنه واقعی) را تنظیم کنید؛ `MONGODB_URI` را تنظیم نکنید. پروژه در این حالت بدون دیتابیس و بدون نوشتن روی فایل‌سیستم اجرا می‌شود. جزئیات در `docs/deployment.md`.
- **میزبان/VPS (حالت local — CMS کامل):** Node.js 22+، MongoDB standalone محلی، `npm ci && npm run setup && npm run doctor && npm run build && npm start` پشت پراکسی معکوس TLS، با دیسک پایدار برای `storage/uploads` و پشتیبان‌گیری دوره‌ای. `NEXT_PUBLIC_SITE_URL` را **قبل از build** روی دامنه نهایی بگذارید.
- **محدودیت مهم Vercel:** حالت `local` روی Vercel پشتیبانی نمی‌شود؛ ذخیره‌سازی محلی روی فایل‌سیستم serverless پایدار نیست و اسکریپت‌های V2 فقط MongoDB محلی standalone را می‌پذیرند.

## امنیت و محدودیت‌های شناخته‌شده

جزئیات کامل در `docs/security.md` آمده است؛ خلاصه صادقانه:

- **`AuditLog` فقط در سطح برنامه append-only است:** pre-hookهای Mongoose ویرایش/حذف را در مسیرهای مدل مسدود می‌کنند، اما MongoDB در این پروژه هیچ نقش/مجوز سطح دیتابیسی برای جلوگیری از `update`/`delete` مستقیم (مثلاً `mongosh` یا درایور خام) ایجاد نمی‌کند. این محدودیت عمداً مستند شده و در تست‌ها هم پوشش داده شده است.
- `recoverPendingAudits` پیاده و تست شده اما هیچ زمان‌بند/مسیر خودکاری آن را به‌طور دوره‌ای اجرا نمی‌کند؛ بازیابی دستی/عملیاتی لازم است. MongoDB standalone تراکنش ندارد؛ Audit و اعلان‌ها تراکنشی نیستند و حذف فیزیکی فایل پس از Audit به‌صورت best-effort انجام می‌شود.
- `notFound()` در صفحات `(panel)` به‌دلیل `loading.tsx` کد وضعیت ۲۰۰ برمی‌گرداند (به‌جز فهرست‌های گروه `(list)` که ۴۰۴ واقعی می‌دهند)؛ UI not-found و `noindex` رندر می‌شود.
- حذف واقعی کاربر پیاده نشده است (فقط غیرفعال‌سازی `isActive`)؛ اعلان برای حساب کاربری/ایمیل و بازیابی رمز وجود ندارد.
- صفحه‌های عمومی `force-dynamic` هستند تا تغییرات مدیریت بلافاصله دیده شوند (بدون cache/CDN استاتیک).
- نمای سایت فقط برای `SUPER_ADMIN` است؛ پالت‌ها سه enum ثابت‌اند (بدون رنگ سفارشی یا CSS دلخواه)، ورود دستی URL تصویر ممکن نیست و تصویر OG ثابت `og-cover.png` است.
- ویرایشگر غنی فقط قالب‌بندی محدود دارد (بدون تصویر/جدول/ویدئو درون متن)؛ HTML ذخیره‌شده در سرور دوباره با فهرست مجاز پاک‌سازی می‌شود؛ آزمون اختصاصی axe برای آن وجود ندارد و ممیزی دسترس‌پذیری E2E سبک و بدون axe است.
- جست‌وجوی عمومی با regex ساده روی `contentText` است (بدون ایندکس متنی)؛ محافظ حذف رسانه با بررسی کاربرد تراکنشی نیست و فقط ذخیره‌سازی محلی پشتیبانی می‌شود.
- در `demo`: فقط‌خواندنی بودن در سطح برنامه است؛ تاریخ‌های fixture ثابت‌اند (انقضای یک اطلاعیه در ۲۰۳۰‑۱۲‑۳۱)؛ مسیر Auth.js برای `/api/auth/*` به `AUTH_SECRET` نیاز دارد ولی صفحات عمومی/پنل demo به آن وابسته نیستند؛ E2E demo فقط دسکتاپ است.
- `src/proxy.ts` فقط وجود کوکی نشست را برای هدایت سریع بررسی می‌کند؛ اعتبار واقعی نشست و مجوزها در layout پنل و تک‌تک Server Actionها سمت سرور بررسی می‌شوند.
