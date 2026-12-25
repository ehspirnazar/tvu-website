# پیشرفت پیاده‌سازی — TVU Website v2

> سند زنده. هر مدل (DeepSeek یا Qwen) باید قبل از هر کار این سند + `git status` + آخرین commitها را بخواند و از نقطه دقیق باقی‌مانده ادامه دهد.

## وضعیت لحظه‌ای

- **تاریخ:** ۲۰۲۶‑۱۲‑۲۵
- **فاز فعلی:** Phase 4b ✅ تکمیل — فاز بعدی: Phase 5 (CMS کامل: گردش خبر، اطلاعیه‌ها/رویدادها، مدیا، نمای سایت، Tiptap، اعلان‌ها)
- **شاخه:** `main`
- **checkpoint فازهای ۱–۲:** `b542e43995a88b6bd3d1cbcb787fb45dbbd79ec9`
- **checkpoint فاز ۳:** `332b1ed93092785bb4c4002bdc9e8f33ac96d722`
- **checkpoint Phase 4a:** `90ee3da973f9c41c96751db4a0bf36a85e9bada6`
- **checkpoint Phase 4b:** (هش واقعی در commit بعدی ثبت می‌شود)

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

## فاز ۴ — مدیریت کاربران، نقش‌ها و مجوزها ✅ تکمیل و راستی‌آزمایی‌شده

### Phase 4a — الزام تغییر رمز در اولین ورود (checkpoint `90ee3da`)

- `PasswordChangeRequiredError` + `AdminAccessOptions { duringPasswordChange }` در `session.ts`: `requireAdmin`/`assertAdmin` بدون پرچم → redirect/throw تا تعیین رمز جدید.
- بنر `Alert tone="danger"` در پروفایل + guard در اکشن‌های خبر + E2E سیکل کامل (ورود → profile → تغییر رمز → `/admin/login?changed=1` → ورود مجدد).
- Seed کاربر `e2e-firstlogin` در global-setup.

### Phase 4b — ماژول واقعی مدیریت کاربران `/admin/users`

**پیاده‌سازی:**
- `src/lib/validations/user.ts` — `createUserSchema`/`updateUserSchema`؛ `MANAGEABLE_ROLES = ["ADMIN","EDITOR","AUTHOR"]` (SUPER_ADMIN قابل انتخاب نیست). مجوزها فقط برای نقش ADMIN معنا دارند و با `ASSIGNABLE_PERMISSIONS` فیلتر می‌شوند.
- `PERMISSION_LABELS` در `src/lib/auth/permissions.ts`.
- `src/services/admin-users.service.ts` — `listAdminUsers` (جستجو + صفحه‌بندی، `ADMIN_USER_PAGE_SIZE=10`) و `getAdminUser`.
- `src/lib/actions/user.actions.ts` — `createUserAction`/`updateUserAction` (بدون حذف؛ غیرفعال‌سازی از طریق `isActive`)؛ هر دو gated با `canManageUsers`؛ رد هدف SUPER_ADMIN و خود-ویرایش؛ بازنشانی رمز → `$inc tokenVersion` + `mustChangePassword: true`؛ نوشتن‌های audited با `runAuditedWrite` و entityType `"AdminUser"`؛ duplicate username/email → fieldErrors؛ short-circuit «تغییری نکرد».
- `src/components/admin/user-form.tsx` — فرم مشترک create/edit (react-hook-form + zodResolver)؛ چک‌باکس‌های مجوز فقط وقتی role=ADMIN نمایش داده می‌شوند (`useWatch`).
- صفحات: `/admin/users` (فهرست/جستجو/صفحه‌بندی + Alert رد اگر `!canManageUsers` + ردیف محافظت‌شده «حساب محافظت‌شده» بدون لینک ویرایش)، `/admin/users/new`، `/admin/users/[id]` (notFound برای ناموجود/SUPER_ADMIN/خود).
- `panel-nav.ts`: آیتم users از `placeholder` خارج شد.

**تست‌ها:**
- ۵ تست unit برای اسکیمای کاربر در `tests/unit/validations.test.ts` (مجموع ۸۵ تست).
- Seed `e2e-plainadmin` (نقش ADMIN، مجوزها `[]`، رمز `Plain-Admin-Test-1`) + پاک‌سازی هدفمند `AdminUser.deleteMany({ username: { $regex: /^e2e-user-/ } })` در global-setup تا runهای تکراری با یکتایی username/email تداخل نکنند.
- ۵ تست E2E در describe «مدیریت کاربران»: ایجاد از فرم؛ ویرایش نقش (AUTHOR→EDITOR) + بازنشانی رمز + assertion لاگ («ویرایش کاربر» به‌عنوان جدیدترین رکورد، ترتیب desc)؛ سیکل ورود با رمز بازنشانی‌شده + الزام تغییر رمز + ورود نهایی؛ رد مدیر بدون مجوز (`e2e-plainadmin`) از فهرست و فرم ساخت؛ حفاظت SUPER_ADMIN (ردیف محافظت‌شده، بدون لینک ویرایش، notFound UI برای صفحه ویرایش).

**راستی‌آزمایی Phase 4b:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۰ فایل / ۸۵ تست) · `npm run build` ✅ (۳ مسیر users ثبت شدند) · `npm run test:e2e` ✅ (**۳۷ تست**، ۴۰.۱ ثانیه) با `PLAYWRIGHT_CHROMIUM_PATH`.

**نکته صادقانه:** صفحه ویرایش SUPER_ADMIN پاسخ HTTP **200** می‌دهد نه 404 — به‌دلیل وجود `loading.tsx` در `(panel)` پاسخ استریم می‌شود و وضعیت پیش از `notFound()` قفل می‌شود (رفتار مستند Next.js؛ مشابه `news/[id]`). UIِ not-found با متای `noindex` رندر می‌شود و فرم ویرایش هرگز نمایش داده نمی‌شود. تست E2E همین را بررسی می‌کند (UI + noindex، نه کد وضعیت).

**محدودیت‌های شناخته‌شده Phase 4b:**
- حذف واقعی کاربر پیاده نشده (عمداً — فقط غیرفعال‌سازی)؛ اگر لازم شد باید با حفاظت SUPER_ADMIN و audit جداگانه اضافه شود.
- ستون‌های «تصویر/آخرین ورود/فعالیت» در فهرست هنوز کامل نیست (فقط نقش، وضعیت، فعال/غیرفعال).
- ارتقای نقش توسط ADMIN به SUPER_ADMIN مسدود است (MANAGEABLE_ROLES)، اما کاهش رتبه خودِ SUPER_ADMIN هم مسدود است (خود-ویرایش و هدف محافظت‌شده).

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
| ۲۰۲۶‑۱۲‑۲۵ | Phase 4b: پیاده‌سازی ماژول مدیریت کاربران (اسکیما/سرویس/اکشن‌ها/فرم/۳ صفحه) + تست‌های unit و E2E | ✅ |
| ۲۰۲۶‑۱۲‑۲۵ | typecheck + lint + `npm test` (۸۵) + `build` + `test:e2e` (۳۷ تست، ۴۰.۱ ثانیه) پس از Phase 4b | ✅ همه سبز |
| ۲۰۲۶‑۱۲‑۲۵ | checkpoint Phase 4b → commit (هش واقعی در commit بعدی ثبت می‌شود) | ✅ |