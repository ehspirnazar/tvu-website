# تحویل مدل جایگزین (Backup Model Handoff)

> این سند برای مدل بعدی (مثلاً بازگشت DeepSeek) نوشته شده تا دقیقاً بداند چه انجام شده، چه تایید شده و چه باقی مانده.

## وضعیت کلی (تاییدشده)

- فاز ۱ (زیرساخت دیتابیس/احراز هویت) و فاز ۲ (طراحی + سایت عمومی) تکمیل و commit شده‌اند.
-Checkpoint فازهای ۱–۲: commit `b542e43995a88b6bd3d1cbcb787fb45dbbd79ec9` (۱۱۲ فایل؛ شامل docs).
- پیش از آن checkpoint: `typecheck` ✅، `lint` ✅، `npm test` ✅ (۱۰ فایل / ۸۰ تست).

## کارهای انجام‌شده توسط Qwen در این جلسه

### ۱. ایجاد اسناد (تاییدشده — محتوایشان با کد راستی‌آزمایی شد)
- `docs/project-architecture.md` — توصیف واقعی لایه‌ها، معماری احراز هویت/امنیت، ذخیره‌سازی media، وضعیت demo.
- `docs/implementation-progress.md` — سند زنده پیشرفت با دستورالعمل بازیابی.

### ۲. Phase 3 — بازنشانی پوسته پنل مدیریت (✅ پیاده‌سازی و راستی‌آزمایی‌شده)
فایل‌های جدید:
- `src/components/admin/panel-nav.ts` — پیکربندی ناوبری با گروه‌ها؛ آیتم‌های ماژول آینده با فلگ `placeholder` («به‌زودی») + تابع `breadcrumbLabel`.
- `src/components/admin/admin-shell.tsx` — کلاینت‌کامپوننت پوسته: ستون کناری دسکتاپ **جمع‌شونده** (w-64 ↔ w-16 با aria-label روی لینک‌ها)، نوار بالا چسبان با **مسیر‌نما (breadcrumbs)**، **ورودی اعلان‌ها** (لینک به `/admin/notifications`)، **ThemeToggle**، **منوی حساب** (دراپ‌داون: پروفایل من / مشاهده وب‌سایت، بسته با Esc و کلیک بیرون)، و **کشوی موبایل** (dialog با aria-label «منوی پنل» — همان که E2E پاسخ‌داده).
- `src/components/admin/coming-soon.tsx` — صفحه موقت ماژول‌ها (Badge «به‌زودی» + EmptyState + بازگشت به داشبورد).
- ۹ صفحه placeholder زیر `src/app/admin/(panel)/`: `announcements`, `events`, `categories`, `quick-links`, `media`, `appearance`, `users`, `notifications`, `settings` — هرکدام `requireAdmin` + متن صادقانه «در ادامه پیاده‌سازی می‌شود» (هیچ داده/عملیات واقعی ندارند).

فایل‌های ویرایش‌شده:
- `src/app/admin/(panel)/layout.tsx` — استفاده از `AdminShell` به‌جای `AdminSidebar`؛ فرم خروج (Server Action) همچنان به‌عنوان prop `footer` پاس داده می‌شود.
- `src/app/admin/(panel)/news/page.tsx` — فیلتر وضعیت حالا هر چهار وضعیت مدل (`DRAFT/PENDING_REVIEW/PUBLISHED/REJECTED`) را می‌پذیرد + بج statuses دقیق (`STATUS_META`).

فایل حذف‌شده:
- `src/components/admin/admin-sidebar.tsx` (جایگزین شده با `admin-shell.tsx`). هیچ ارجاع باقی‌ماندی ندارد (grep شد).

### سازگاری با E2E (تاییدشده با اجرا)
- دکمه «خروج از حساب» در فوتر سایدبار باز (حالت پیش‌فرض دسکتاپ) باقی است → `admin.spec.ts` خط ۵۷ سالم ✅
- دکمه «باز کردن منو» + dialog «منوی پنل» + لینک «گزارش فعالیت‌ها» در کشوی موبایل حفظ شده → `responsive.spec.ts` سالم ✅
- برچسب‌های داشبورد («کل اخبار»، «آخرین تغییرات ثبت‌شده»، «خبر جدید»، «ایجاد خبر جدید») دست‌نخورده ✅

### نتایج راستی‌آزمایی Phase 3 (همه اجرا و سبز شدند)
- `npm run typecheck` ✅ · `npm run lint` ✅
- `npm test` ✅ — ۱۰ فایل / ۸۰ تست
- `npm run build` ✅ — ۹ مسیر placeholder جدید در جدول routeها ثبت شدند
- `npm run test:e2e` ✅ — ۳۱ تست (۳۹.۸ ثانیه) با `PLAYWRIGHT_CHROMIUM_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"`

## commit checkpoint فاز ۳

- هش: (در `docs/implementation-progress.md` پس از commit ثبت می‌شود)

## تصمیم‌های معماری (برای بازبینی)

1. **خروج از حساب** فقط در فوتر سایدبار/کشو ماند (نه در منوی حساب) تا نام دسترس‌پذیر «خروج از حساب» همیشه visible باشد (E2E بدون باز کردن منو روی آن کلیک می‌کند). اگر DeepSeek می‌خواهد خروج را در منوی حساب ببرد، باید `admin.spec.ts` را هم تغییر دهد (باز کردن منو قبل از کلیک).
2. آیتم‌های placeholder **لینک هستند** (به صفحه «به‌زودی» می‌روند) نه غیرفعال — رضایت‌بخش‌تر و صادقانه؛ اگر نیاز به aria-disabled واقعی است، تغییر آسان است.
3. جمع‌کردن سایدبار بدون persist (فقط state) — عمداً ساده برای پرهیز از hydration ناسازگاری.
4. مسیر‌نما از `pathname` مشتق می‌شود (بدون prop از صفحات) — برای `/admin/news/<id>` برچسب «مدیریت اخبار» می‌دهد (دقیق‌تر می‌شود اگر صفحات برچسب اختصاصی بدهند).

## اقدامات بعدی پیشنهادی (به ترتیب)

1. Phase 4: مدیریت کاربران (server-side حفاظت SUPER_ADMIN، تغییر اجباری رمز، ابطال نشست‌ها) — ابتدا `src/lib/auth/session.ts` و `permissions.ts` را دقیق بخوانید؛ این subsystem پرخطر است. قوانین فعلی `permissions.ts` بررسی‌شده و تست‌شده هستند (unit tests موجود).
2. Phase 5: گردش خبر + CMS + Tiptap + sanitize + notifications.
3. Phase 6: demo mode. Phase 7: QA + README فارسی + استقرار.

## خطاهای شناخته‌شده / محدودیت‌ها

- `AuditLog` immutability فقط application-level است (pre-hookهای Mongoose) — در Phase 7 باید صادقانه مستند شود.
- سایت عمومی فعلاً داده‌های ثابت (site.ts) برای حوزه‌ها/خدمات دارد؛ تجمیع DB در Phase 5.
- demo mode فقط گارد env دارد؛ پیاده‌سازی کامل نکرده.