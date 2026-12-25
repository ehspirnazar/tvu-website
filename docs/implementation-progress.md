# پیشرفت پیاده‌سازی — TVU Website v2

> سند زنده. هر مدل (DeepSeek یا Qwen) باید قبل از هر کار این سند + `git status` + آخرین commitها را بخواند و از نقطه دقیق باقی‌مانده ادامه دهد.

## وضعیت لحظه‌ای

- **تاریخ:** ۲۰۲۶‑۱۲‑۲۵
- **فاز فعلی:** Phase 4a ✅ تکمیل — فاز بعدی: Phase 4b (ماژول واقعی مدیریت کاربران `/admin/users`)
- **شاخه:** `main`
- **checkpoint فازهای ۱–۲:** `b542e43995a88b6bd3d1cbcb787fb45dbbd79ec9`
- **checkpoint فاز ۳:** `332b1ed93092785bb4c4002bdc9e8f33ac96d722`
- **checkpoint Phase 4a:** `90ee3da973f9c41c96751db4a0bf36a85e9bada6`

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

## فاز ۳ — بازنشانی داشبورد مدیریت ✅ تکمیل و راستی‌آزمایی‌شده

**انجام‌شده:**
- `src/components/admin/panel-nav.ts` — ناوبری گروه‌بندی‌شده؛ آیتم‌های ماژول آینده با فلگ `placeholder` («به‌زودی») + `breadcrumbLabel`.
- `src/components/admin/admin-shell.tsx` — ستون کناری دسکتاپ جمع‌شونده (w-64↔w-16)، نوار بالا چسبان با مسیر‌نما + ورودی اعلان‌ها + ThemeToggle + منوی حساب (Esc/کلیک‌بیرون)، کشوی موبایل (dialog «منوی پنل» — سازگار با E2E).
- `src/components/admin/coming-soon.tsx` + ۹ صفحه placeholder: `announcements`, `events`, `categories`, `quick-links`, `media`, `appearance`, `users`, `notifications`, `settings` — همگی `requireAdmin` و متن صادقانه «به‌زودی» (بدون داده/عملیات).
- `layout.tsx` پنل → `AdminShell`؛ فرم خروج (Server Action) حفظ شد.
- صفحه مدیریت اخبار: فیلتر هر چهار وضعیت (`DRAFT/PENDING_REVIEW/PUBLISHED/REJECTED`) + بج وضعیت دقیق.
- `admin-sidebar.tsx` حذف شد (جایگزین شد؛ بدون ارجاع باقی‌مانده).
- داشبورد/لاگ/پروفایل/ورود با برچسب‌های E2E دست‌نخورده («کل اخبار»، «آخرین تغییرات ثبت‌شده»، «خبر جدید»، «خروج از حساب»، «باز کردن منو»، «گزارش فعالیت‌ها»).

**راستی‌آزمایی:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۰ فایل/۸۰ تست) · `npm run build` ✅ (۹ مسیر جدید ثبت شدند) · `npm run test:e2e` ✅ (۳۱ تست، ۳۹.۸ ثانیه، با `PLAYWRIGHT_CHROMIUM_PATH`).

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
| ۲۰۲۶‑۱۲‑۲۵ | checkpoint فازهای ۱–۲ → commit `b542e43` | ✅ |
| ۲۰۲۶‑۱۲‑۲۵ | پیاده‌سازی Phase 3 (shell + placeholders + فیلتر وضعیت اخبار) | ✅ |
| ۲۰۲۶‑۱۲‑۲۵ | typecheck + lint + `npm test` (۸۰) + `build` + `test:e2e` (۳۱) پس از Phase 3 | ✅ همه سبز |
| ۲۰۲۶‑۱۲‑۲۵ | Phase 4a: الزام تغییر رمز (session guards + profile banner + guard خبرها + تست E2E) | ✅ |
| ۲۰۲۶‑۱۲‑۲۵ | typecheck + lint + `npm test` (۸۰) + `build` + `test:e2e` (۳۲) پس از Phase 4a | ✅ همه سبز |
| ۲۰۲۶‑۱۲‑۲۵ | checkpoint Phase 4a → commit `90ee3da` | ✅ |