# پیشرفت پیاده‌سازی — TVU Website v2

> سند زنده. هر مدل (DeepSeek یا Qwen) باید قبل از هر کار این سند + `git status` + آخرین commitها را بخواند و از نقطه دقیق باقی‌مانده ادامه دهد.

## وضعیت لحظه‌ای

- **تاریخ:** ۲۰۲۶‑۱۲‑۲۵
- **فاز فعلی:** Phase 3 — بازنشانی داشبورد مدیریت (آستانه: committing checkpoint فازهای ۱–۲)
- **شاخه:** `main`
- **HEAD قبل از checkpoint:** `62f5ca8` (ADD: project published v1.0.0)
- **checkpoint فازهای ۱–۲:** (هش بعد از commit در پایین ثبت می‌شود)

## فاز ۱ — زیرساخت دیتابیس و احراز هویت ✅ تکمیل و راستی‌آزمایی‌شده

- مدل‌های Mongoose (AdminUser با `uniq_super_admin`، News، NewsCategory، Announcement، Event، EducationCategory، QuickLink، SiteSettings، MediaAsset، Notification، AuditLog، LoginAttempt)
- `src/lib/env.ts` (local/demo، گارد `_test`)، `src/lib/db/*`، `src/lib/auth/*` (argon2، session با tokenVersion، permissions، rate-limit)
- `src/lib/audit/engine.ts` (Pending Audit + recovery — محافظت application-level)
- `src/lib/storage/*` (magic-bytes، 5MB، UUID، path-traversal guard) + `/api/media/images/[...key]`
- اسکریپت‌های `setup` / `doctor` / `db:seed` با خروجی انگلیسی
- حذف Prisma/V1؛ `.env`/.env.local دست‌نخورده

## فاز ۲ — سیستم طراحی + وب‌سایت عمومی ✅ تکمیل و راستی‌آزمایی‌شده

- توکن‌های کامل در `globals.css` (روشن/تاریک)، Vazirmatn لوکال، متادیتا/OG + `public/images/og-cover.png`
- بازنشانی هدر/فوتر/هیرو/اخبار/حوزه‌ها/خدمات + 404/500/loading + رفع overflow موقت 360px
- راستی‌آزمایی (انجام‌شده در Phase 2): typecheck ✅، lint ✅، `npm test` ✅ (۱۰ فایل / ۸۰ تست)، `npm run build` ✅، `npm run test:e2e` ✅ (۳۱ تست) با `PLAYWRIGHT_CHROMIUM_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"`

## فاز ۳ — بازنشانی داشبورد مدیریت ⏳ در حال انجام

**انجام‌شده:** بررسی کامل وضعیت فعلی پنل (layout, sidebar, dashboard, news, logs, profile, login).
**باقی‌مانده:**
1. commit checkpoint فازهای ۱–۲ (پس از تایید تست‌ها)
2. سایدبار بازنشانی: منوی جمع‌شونده + آیتم‌های ناوبری فازهای آینده (اطلاعیه‌ها، رویدادها، دسته‌های آموزشی، لینک‌های سریع، کتابخانه مدیا، نمای سایت، کاربران و نقش‌ها، اعلان‌ها، تنظیمات) به‌صورت placeholder/غیرفعال
3. هدر پنل: breadcrumbs + منوی پروفایل + ورودی اعلان‌ها + کنترل تم + منوی موبایل
4. صفحه placeholder برای ماژول‌های آینده (به‌وضوح «به‌زودی»)
5. بهبود overview با داده واقعی DB (آمار واقعی نگه داشته شود)
6. حفظ CRUD/auth فعلی و تست‌های E2E (نام‌های قابل‌دسترس: «خبر جدید»، «ایجاد خبر»، «ذخیره تغییرات»، «کل اخبار»، «آخرین تغییرات ثبت‌شده» …)

## فاز ۴ — مدیریت کاربران، نقش‌ها و مجوزها ⏳ شروع‌نشده

- UI کامل مدیریت کاربران (لیست/جستجو/فیلتر/صفحه‌بندی/ساخت/ویرایش/نقش/مجوز/فعال-غیرفعال/تصویر/آخرین ورود/فعالیت)
- قوانین server-side: حفاظت SUPER_ADMIN (حذف/غیرفعال‌سازی/تنزل رتبه/تغییر مجوز)، جلوگیری از ارتقای نقش توسط ADMIN
- تغییر اجباری رمز در اولین ورود (بلاک کردن همه صفحات/عملیات جز تعویض رمز و خروج) + ابطال نشست‌ها
- تست‌های امنیتی (escalation، حفاظت SUPER_ADMIN، مالکیت، session revocation، دسترسی حساب غیرفعال، یکپارچگی audit)

## فاز ۵ — CMS کامل ⏳ شروع‌نشده

- گردش خبر `DRAFT → PENDING_REVIEW → PUBLISHED/REJECTED` + درخواست بازنگری + ارسال مجدد
- CRUD کامل اطلاعیه‌ها و رویدادها؛ دسته‌های آموزشی + لینک‌های سریع (ترتیب/فعال‌سازی/تجمیع عمومی)
- کتابخانه مدیا (آداپتور موجود؛ لیست/جستجو/فیلتر/پیش‌نمایش/متادیتا/کاربرد؛ محافظ حذف مدیای در حال استفاده)
- نمای سایت فقط SUPER_ADMIN (لوگو/هیرو/تصویر پیش‌فرض/فوتر/پالت‌ها؛ validation؛ بدون تزریق HTML/JS/CSS)
- ویرایشگر Tiptap (اگر واقعی موجود نیست نصب شود) + sanitize XSS + سازگار SSR
- اعلان‌ها (submit/approve/reject/revision/publish) با polling سبک؛ audit عملیات CMS؛ نمایش عمومی فقط محتوای منتشرشده

## فاز ۶ — حالت demo read-only + سازگاری Vercel ⏳ شروع‌نشده

- fixtures قطعی مستقل از MongoDB؛ صفحات عمومی demo؛ داشبورد read-only؛ مسدودسازی server-side تمام mutationها؛ پاسخ خطای یکنواخت
- بیلد demo بدون `MONGODB_URI`؛ تست‌های امنیتی (بدون Mongo/FS write/mutation/credential leak)

## فاز ۷ — QA نهایی و تحویل ⏳ شروع‌نشده

- ممیزی عملکرد/امنیت/کارایی/a11y/localization؛ مستندسازی صادقانه immutability اپلیکیشنی vs دیتابیس
- `typecheck` + `lint` + `test` + `build` + demo build بدون `MONGODB_URI` + `test:e2e` با `_test` DB
- README فارسی کامل + راهنمای استقرار + commit نهایی و ثبت هش

## دستورالعمل بازیابی (برای هر مدل جایگزین)

1. `git status` + `git log -3` را ببین؛ کارهای commit‌نشده را با این سند تطبیق بده.
2. این سند را بخوان؛ فقط از «باقی‌مانده» فاز فعلی ادامه بده.
3. هر واحد منطقی: تست مرتبط → مرور diff → به‌روزرسانی این سند و `docs/backup-model-handoff.md` → commit → ثبت هش در همین فایل.
4. `.env`/`.env.local` را هرگز دست نزن؛ تست‌ها فقط با DB‌های `_test`.

## لاگ رویدادهای اجراشده

| تاریخ | رویداد | نتیجه |
|---|---|---|
| ۲۰۲۶‑۱۲‑۲۵ | typecheck + lint (پیش از checkpoint فاز ۱–۲) | ✅ هر دو بدون خطا |
| ۲۰۲۶‑۱۲‑۲۵ | ایجاد `docs/project-architecture.md` و این سند | ✅ |