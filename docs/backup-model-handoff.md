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

- هش: `332b1ed93092785bb4c4002bdc9e8f33ac96d722`

## Phase 4a — الزام تغییر رمز در اولین ورود (✅ پیاده‌سازی و راستی‌آزمایی‌شده)

**مسئله که رفع شد:** فیلد `mustChangePassword` در مدل وجود داشت و صفحه ورود به `/admin/profile` هدایت می‌کرد، ولی هیچ enforcement سمت سرور وجود نداشت — کاربر با رمز اولیه می‌توانست کل پنل را مرور کند.

فایل‌های ویرایش‌شده:
- `src/lib/auth/session.ts` — `PasswordChangeRequiredError` + نوع `AdminAccessOptions { duringPasswordChange?: boolean }`. `requireAdmin(opts?)` اگر `mustChangePassword` و پرچم نگذاشته باشد → redirect به `/admin/profile`؛ `assertAdmin(opts?)` همان وضعیت → throw. چون `getAdmin` با `cache()` per-request است، layout و page یک نتیجه را می‌بینند.
- `src/app/admin/(panel)/layout.tsx` — `requireAdmin({ duringPasswordChange: true })` (جلوگیری از حلقه redirect؛ مسدودسازی واقعی در صفحات/اکشن‌ها).
- `src/app/admin/(panel)/profile/page.tsx` — همان پرچم + بنر `Alert tone="danger"` (role="alert") وقتی `mustChangePassword` + پاس دادن `passwordRequired` به فرم.
- `src/lib/actions/profile.actions.ts` — `assertAdmin({ duringPasswordChange: true })` (تغییر رمز دقیقاً کاری است که الزام را رفع می‌کند) + اگر `mustChangePassword` و `newPassword` خالی باشد → fieldError (وگرنه کاربر بدون تغییر «ذخیره» می‌کند و در بلوکی می‌ماند).
- `src/lib/actions/news.actions.ts` — import + یک branch در `guard()`: «ابتدا باید رمز عبور را تغییر دهید…». هر ۵ اکشن خبر از این wrapper عبور می‌کنند (grep شد: تمام `assertAdmin()` بدون پرچم داخل guard هستند).
- `src/components/admin/profile-form.tsx` — prop `passwordRequired`: legend «الزامی در اولین ورود» + hint متفاوت.
- `tests/e2e/global-setup.ts` — seed کاربر `e2e-firstlogin` / `e2e-firstlogin@example.com` با رمز `First-Login-Test-1`، نقش AUTHOR، `mustChangePassword: true` (upsert/reset هر run؛ فقط دیتابیس E2E).
- `tests/e2e/admin.spec.ts` — تست جدید: ورود → redirect به profile + بنر alert → `/admin/dashboard` مسدود (redirect) → تغییر رمز به `Changed-Password-2` → redirect به `/admin/login?changed=1` (ابطال نشست‌ها با tokenVersion) → ورود مجدد → dashboard باز می‌شود.

**نتایج راستی‌آزمایی Phase 4a (همه اجرا و سبز شدند):**
- `npm run typecheck` ✅ · `npm run lint` ✅
- `npm test` ✅ — ۱۰ فایل / ۸۰ تست
- `npm run build` ✅
- `npm run test:e2e` ✅ — **۳۲ تست** (۵۳.۹ ثانیه)

**تصمیم‌ها:**
1. SUPER_ADMIN موجود در E2E با `mustChangePassword: false` seed می‌شود → ۳۱ تست قبلی دست‌نخورده.
2. بنر با `tone="danger"` انتخاب شد چون `Alert` فقط danger را `role="alert"` رندر می‌کند (بقیه `role="status"`) — assert تست بدون change در `form.tsx` کار می‌کند.
3. مسدودسازی فقط در صفحات `(panel)` و اکشن‌ها است؛ proxy تغییری نکرد (احتمالاً پرچم لازم نمی‌شود چون صفحه ورود خودش mustChangePassword را در result فرم بررسی می‌کند).

## commit checkpoint Phase 4a

- هش: `90ee3da973f9c41c96751db4a0bf36a85e9bada6` (۱۰ فایل؛ کد + تست + docs)

## Phase 4b — ماژول واقعی مدیریت کاربران `/admin/users` (✅ پیاده‌سازی و راستی‌آزمایی‌شده)

فایل‌های جدید:
- `src/lib/validations/user.ts` — `createUserSchema`/`updateUserSchema` + `MANAGEABLE_ROLES = ["ADMIN","EDITOR","AUTHOR"]`. SUPER_ADMIN عمداً در لیست نقش‌ها نیست؛ مجوزها فقط برای role=ADMIN معنا دارند و با `ASSIGNABLE_PERMISSIONS` فیلتر می‌شوند.
- `src/services/admin-users.service.ts` — `listAdminUsers` (جستجو با `escapeRegExp` + صفحه‌بندی، `ADMIN_USER_PAGE_SIZE=10`، ترتیب `createdAt: 1`) و `getAdminUser`.
- `src/lib/actions/user.actions.ts` — `createUserAction`/`updateUserAction`. بدون حذف (عمداً — غیرفعال‌سازی از طریق `isActive`). هر دو gated با `canManageUsers`؛ رد هدف SUPER_ADMIN و خود-ویرایش؛ بازنشانی رمز → `$inc tokenVersion` + `mustChangePassword: true`؛ نوشتن‌ها با `runAuditedWrite` و entityType `"AdminUser"`؛ duplicate username/email → fieldErrors؛ اگر «تغییری نکرد» → short-circuit با ok.
- `src/components/admin/user-form.tsx` — فرم مشترک create/edit با react-hook-form + zodResolver؛ مجوزها فقط با role=ADMIN نمایش داده می‌شوند (`useWatch("role")`).
- صفحات `src/app/admin/(panel)/users/`: `page.tsx` (فهرست + جستجو + صفحه‌بندی + Alert رد اگر `!canManageUsers` + ردیف «حساب محافظت‌شده» برای SUPER_ADMIN بدون لینک ویرایش)، `new/page.tsx`، `[id]/page.tsx` (notFound برای ناموجود/SUPER_ADMIN/خود؛ Alert رد اگر `!canManageUsers`).

فایل‌های ویرایش‌شده:
- `src/lib/auth/permissions.ts` — افزودن `PERMISSION_LABELS` (برچسب فارسی مجوزها با tooltip).
- `src/components/admin/panel-nav.ts` — آیتم users از حالت `placeholder` خارج شد.
- `tests/e2e/global-setup.ts` — seed `e2e-plainadmin` (ADMIN، `permissions: []`، رمز `Plain-Admin-Test-1`، `mustChangePassword: false`) + پاک‌سازی هدفمند `AdminUser.deleteMany({ username: { $regex: /^e2e-user-/ } })` قبل از seed تا runهای تکراری با یکتایی username/email تداخل نکنند (توضیح صادقانه در کامنت).
- `tests/unit/validations.test.ts` — ۵ تست اسکیمای کاربر (رمز کوتاه/بدون عدد، username نامعتبر، email نامعتبر، نقش غیرقابل‌انتخاب، فیلتر مجوزها).
- `tests/e2e/admin.spec.ts` — describe جدید «مدیریت کاربران» با ۵ تست: ایجاد از فرم → نمایان شدن در فهرست؛ ویرایش نقش AUTHOR→EDITOR + بازنشانی رمز + assertion جدیدترین لاگ («ویرایش کاربر» — ترتیب desc)؛ سیکل ورود با رمز بازنشانی‌شده → الزام تغییر رمز → تغییر به رمز نهایی → ورود موفق؛ رد مدیر بدون مجوز از فهرست و فرم ساخت؛ حفاظت SUPER_ADMIN (ردیف محافظت‌شده، بدون لینک ویرایش، notFound UI).

**نتایج راستی‌آزمایی Phase 4b (همه اجرا و سبز شدند):**
- `npm run typecheck` ✅ · `npm run lint` ✅
- `npm test` ✅ — ۱۰ فایل / **۸۵ تست**
- `npm run build` ✅ — ۳ مسیر `/admin/users*` ثبت شدند
- `npm run test:e2e` ✅ — **۳۷ تست** (۴۰.۱ ثانیه) با `PLAYWRIGHT_CHROMIUM_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"`

**تصمیم‌ها و نکات صادقانه Phase 4b:**
1. **صفحه ویرایش SUPER_ADMIN وضعیت HTTP 200 می‌دهد، نه 404** — به‌دلیل `loading.tsx` در `(panel)` پاسخ استریم می‌شود و وضعیت قبل از `notFound()` قفل می‌شود (مستند در `node_modules/next/dist/docs` — رفتار استاندارد، مشابه `news/[id]`). UIِ not-found + متای `noindex` رندر می‌شود و فرم ویرایش هرگز نمایش داده نمی‌شود. تست E2E همین را بررسی می‌کند.
2. `sanitize.ts` هر کلید حاوی "password" را از audit snapshot حذف می‌کند — بنابراین `passwordChanged` در before/after payload نیست؛ بازنشانی رمز فقط در `description` لاگ («ویرایش کاربر «…» و بازنشانی رمز عبور») منعکس می‌شود.
3. کست `zodResolver(...) as unknown as Resolver<UserFormValues>` در فرم مشترک — دو اسکیمای create/update در فیلد رمز تفاوت ساختاری دارند؛ هر فرم فقط فیلد حالت خودش را ثبت می‌کند (توضیح در کامنت).
4. تست E2E از `tbody tr` با فیلتر متن استفاده می‌کند چون تعداد ردیف‌ها به داده وابسته است؛ `workers: 1` و `fullyParallel: false` بودن config تضمین می‌کند تست‌های state-dependent داخل فایل ترتیبی اجرا شوند.

## commit checkpoint Phase 4b

- هش: `33bd4eb` (۱۴ فایل؛ کد + تست + docs — ۸۸۷ خط افزوده)

## Phase 5a — گردش کاری خبر (✅ پیاده‌سازی و راستی‌آزمایی‌شده)

فایل‌های جدید/ویرایش‌شده:
- `src/components/admin/news-workflow-panel.tsx` (جدید) — پنل کلاینت گردش کاری در ویرایش خبر: وضعیت (`data-testid="news-status"`)، «ارسال برای بررسی»، «تأیید و انتشار»، «درخواست اصلاح»/«رد خبر» با مودال یادداشت اجباری؛ یادداشت بررسی‌کننده با `Alert tone="danger"`. پنل همیشه رندر می‌شود (حتی وقتی دکمه‌ای نیست) تا وضعیت قابل مشاهده باشد.
- `src/lib/actions/news.actions.ts` — `reviewNewsAction`: یادداشت برای REJECT/REQUEST_CHANGES اجباری (≥۳ کاراکتر) سمت سرور.
- `src/services/admin-news.service.ts` — `getAdminNewsById` فیلدهای گردش کاری (`submittedAt`, `reviewedAt`, `reviewNote`, `publishedAt`, `reviewedBy`) را برمی‌گرداند.
- `src/app/admin/(panel)/news/[id]/page.tsx` — `canEditContent`/`canReviewContent`/`canPublishContent` محاسبه و به پنل/فرم پاس داده می‌شود؛ Badge وضعیت؛ برای غیرمالک فرم ویرایش رندر نمی‌شود؛ `notice` برای PENDING_REVIEW/REJECTED.
- `src/app/admin/(panel)/news/new/page.tsx` + `src/components/admin/news-form.tsx` — prop `canPublish` (گزینه PUBLISHED مخفی برای AUTHOR؛ سرور همچنان بررسی می‌کند) + `notice`.
- `tests/e2e/global-setup.ts` — seed `e2e-author` (AUTHOR/`Author-Test-Pass-1`) و `e2e-editor` (EDITOR/`Editor-Test-Pass-1`).
- `tests/e2e/admin.spec.ts` — describe «گردش کاری خبر» (۱ تست بلند: ساخت/ارسال نویسنده → درخواست اصلاح ویرایشگر → اصلاح/ارسال مجدد نویسنده → تأیید و انتشار ویرایشگر → نمایش عمومی → لاگ‌ها).
- نکته تست: Next.js route announcer هم `role="alert"` دارد؛ در assertهای `getByRole("alert")` باید با `filter({ hasText })` محدود شد.

**راستی‌آزمایی 5a:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۰ فایل / ۸۵ تست) · build ✅ · `npm run test:e2e` ✅ (۳۸ تست، ۴۱.۶ ثانیه).

## Phase 5b — اعلان‌ها (✅ پیاده‌سازی و راستی‌آزمایی‌شده)

- `src/services/notifications.service.ts` (جدید) — `notifyNewsSubmitted` به بررسی‌کنندگان فعال (`canReviewContent("NEWS")`، بدون خود اقدام‌کننده)، `notifyNewsReviewed` به نویسنده (APPROVE→`NEWS_PUBLISHED`، REJECT→`NEWS_REJECTED`، REQUEST_CHANGES→`CHANGES_REQUESTED`؛ با یادداشت بررسی‌کننده؛ بدون خود-اعلان)، `listNotifications`/`countUnreadNotifications`/`markNotificationRead`/`markAllNotificationsRead` با فیلتر `recipientId`. درج اعلان best-effort است (پس از commit عملیات Auditشده؛ خطای اعلان log می‌شود و عملیات را خراب نمی‌کند).
- `src/lib/actions/notification.actions.ts` (جدید) — شمارش خوانده‌نشده برای polling + خواندن یک/همه؛ همه با `assertAdmin`.
- `src/components/admin/notification-bell.tsx` (جدید) — زنگ نوار بالا با polling ۳۰ ثانیه‌ای فقط در تب نمایان + focus/visibility + رویداد `notifications:changed`؛ `data-testid="notification-badge"`.
- `src/components/admin/notification-actions.tsx` (جدید) — دکمه‌های «خوانده شد»/«خواندن همه».
- `src/components/admin/notification-meta.ts` (جدید) — برچسب/رنگ نوع‌ها.
- `src/app/admin/(panel)/notifications/page.tsx` — صفحه واقعی با فیلتر خوانده‌نشده، صفحه‌بندی، لینک مشاهده و EmptyState؛ جای ComingSoon را گرفت.
- `src/lib/actions/news.actions.ts` — فراخوانی emit پس از submit/review؛ `src/components/admin/panel-nav.ts` و `admin-shell.tsx` به‌روزرسانی شدند.
- E2E: تست گردش کاری حالا زنگ/صفحه اعلان‌ها/خوانده‌شدن/خواندن همه را هم پوشش می‌دهد؛ global-setup اعلان‌های حساب‌های تستی را پاک می‌کند.
- **نکته تست:** aria-label دکمه «خوانده شد» برابر «علامت‌گذاری اعلان «...» به‌عنوان خوانده‌شده» است؛ در تست با همان نام یا `/علامت‌گذاری اعلان/` جست‌وجو کنید. لینک زنگ `data-testid="notification-bell"` دارد (لینک ستون کناری هم نام «اعلان‌ها» دارد و otherwise strict mode می‌شکند).
- **محدودیت‌ها:** اعلان‌ها تراکنشی نیستند؛ `NEWS_APPROVED` فعلاً emit نمی‌شود (تأیید = انتشار)؛ اعلان‌های حساب کاربری هنوز emit نمی‌شوند.

**راستی‌آزمایی 5b:** typecheck ✅ · lint ✅ · `npm test` ✅ (۸۵ تست) · build ✅ · `npm run test:e2e` ✅ (۳۸ تست، ۴۹.۸ ثانیه). checkpoint: `5b` (هش در progress doc ثبت می‌شود).

## Phase 5c — CRUD اطلاعیه‌ها و رویدادها (✅ پیاده‌سازی و راستی‌آزمایی‌شده)

فایل‌های جدید:
- `src/lib/content/kinds.ts` — `ContentKind = "announcements" | "events"` با متادیتای بخش/entityType/برچسب/مسیر.
- `src/lib/validations/content.ts` — `announcementSchema`/`eventSchema`.
- `src/services/admin-content.service.ts` — `listAdminEntries`/`getAdminEntryById` مشترک (با cast صریح مدل‌ها).
- `src/lib/actions/content.actions.ts` — CRUD + submit/review با `runAuditedWrite`، guard مجوزها و snapshot hash محتوا.
- `src/components/admin/content-workflow-panel.tsx` — پنل گردش کاری مشترک سه بخش (جایگزین `news-workflow-panel.tsx`؛ در صفحه خبر هنوز `data-testid="news-status"` و در بقیه `content-status`).
- `src/components/admin/announcement-form.tsx` + `event-form.tsx` + `delete-entry-button.tsx` + `content-status.ts`.
- `src/app/admin/(panel)/announcements/{page,new/page,[id]/page}.tsx` و `src/app/admin/(panel)/events/{page,new/page,[id]/page}.tsx`.
- `src/lib/utils/datetime.ts`.
- `tests/unit/content.test.ts`.

فایل‌های ویرایش‌شده:
- `src/models/enums.ts` + `src/components/admin/notification-meta.ts` — انواع اعلان اطلاعیه/رویداد.
- `src/services/notifications.service.ts` — `notifyContentSubmitted`/`notifyContentReviewed` (خبر/اطلاعیه/رویداد؛ wrappers خبر حفظ شد).
- `src/lib/actions/content.actions.ts` — emit اعلان بعد از submit/review + `revalidatePath("/admin/notifications")`.
- `src/components/admin/panel-nav.ts` — announcements/events از placeholder خارج شدند.
- `src/app/admin/(panel)/news/[id]/page.tsx` — استفاده از `ContentWorkflowPanel`.
- `tests/e2e/admin.spec.ts` — describe «اطلاعیه‌ها و رویدادها» (۲ تست).

**راستی‌آزمایی 5c:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۱ فایل / ۹۷ تست) · build ✅ · `npm run test:e2e` ✅ (۴۰ تست، ۵۲٫۶ ثانیه). checkpoint: `7ae41eeb0c54c39e07216e43e8f5bf50b63c41dc`.

**نکات/محدودیت‌ها:**
- تبدیل datetime-local در فرم‌ها داخل `useEffect` انجام می‌شود تا مقادیر ISO سرور با منطقه زمانی مرورگر ناسازگار نباشند (در E2E مقدار پیش‌پرشده تاریخ‌ها بررسی می‌شود).
- صفحات عمومی اطلاعیه/رویداد هنوز نیستند؛ `expiresAt` در سمت عمومی اعمال نشده چون صفحه عمومی وجود ندارد.
- `contentFormat` فعلاً `"plain"` است تا Tiptap در 5g.
- E2E اعلان‌ها در تست اطلاعیه بر اساس متن/عنوان آیتم بررسی می‌شود، نه شمارش دقیق نشانگر (چون تست گردش خبر اعلان‌های خوانده‌نشده باقی می‌گذارد).

## Phase 5d — حوزه‌های آموزشی و لینک‌های سریع + تجمیع عمومی (✅ پیاده‌سازی و راستی‌آزمایی‌شده)

فایل‌های جدید:
- `src/lib/validations/taxonomy.ts` — `educationCategorySchema` (تبدیل `skills` با `parseSkills`)، `quickLinkSchema`، `hostFromHref`.
- `src/services/admin-taxonomy.service.ts` — لیست/جزئیات دسته‌ها و لینک‌ها مرتب بر `order`.
- `src/lib/actions/taxonomy.actions.ts` — CRUD + فعال/غیرفعال‌سازی با `assertAdmin`، مجوز `MANAGE_EDUCATION`/`MANAGE_QUICK_LINKS`، `runAuditedWrite` (حذف قطعی چون `deletedAt` ندارند) و revalidate.
- `src/components/admin/category-form.tsx` + `quick-link-form.tsx` + `active-toggle.tsx` + `delete-taxonomy-button.tsx` + `permission-denied.tsx` + `taxonomy-meta.ts`.
- صفحات `src/app/admin/(panel)/categories/{page,new/page,[id]/page}.tsx` و `src/app/admin/(panel)/quick-links/{page,new/page,[id]/page}.tsx`.
- `src/services/public-content.service.ts` + `src/lib/content/public-types.ts` — تجمیع DB (`isActive: true`، مرتب بر `order` سپس `createdAt`) با fallback ثابت در demo.
- `tests/unit/taxonomy.test.ts`.

فایل‌های ویرایش‌شده:
- `src/components/admin/panel-nav.ts` — حذف placeholder دو ماژول.
- `src/lib/validations/content.ts` — export شدن `imageRule` برای استفاده مشترک (بدون تغییر رفتار).
- `src/app/(public)/(home)/page.tsx`، `src/app/(public)/layout.tsx`، `src/app/(public)/fields/[slug]/page.tsx` (force-dynamic و DBمحور + تصویر شاخص)، `src/app/sitemap.ts`.
- `src/components/layout/{site-header,site-footer,systems-menu,mobile-nav,service-icon}.tsx` و `src/components/home/{fields-section,services-section,field-icon}.tsx` — prop‌محور با `PublicServiceLink`/`PublicField`؛ در `not-found.tsx` از `staticPublicServices()` به‌عنوان fallback استفاده می‌شود.
- `scripts/seed.ts` + `tests/e2e/global-setup.ts` — Seed idempotent دسته‌های آموزشی (`FIELDS`) و ۶ لینک سریع (`SERVICES`) با `$setOnInsert`؛ پاک‌سازی `e2e-`/`/e2e-link-` در global-setup.
- `tests/e2e/admin.spec.ts` — describe «حوزه‌های آموزشی و لینک‌های سریع» (۳ تست: چرخه کامل دسته، چرخه کامل لینک، رد دسترسی مدیر بدون مجوز).

**راستی‌آزمایی 5d:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۲ فایل / ۱۰۷ تست) · build ✅ · `npm run test:e2e` ✅ (۴۳ تست، ۵۹٫۸ ثانیه). checkpoint: `8579482a52cb241ade900790bd243811946ea3ff`.

**تصمیم‌ها/نکات:**
- نگاشت مجوزها: `MANAGE_EDUCATION` برای `/admin/categories` و `MANAGE_QUICK_LINKS` برای `/admin/quick-links`؛ `MANAGE_CATEGORIES` برای آینده (`NewsCategory`) رزرو ماند.
- حذف دسته/لینک قطعی است چون مدل‌ها `deletedAt` ندارند؛ سابقه حذف در AuditLog می‌ماند و slug آزاد می‌شود.
- `host` لینک سریع سمت سرور از `new URL(href).host` محاسبه می‌شود، نه از ورودی کاربر.
- E2Eهای عمومی به وجود دسته `ict` و ۶ لینک فعال وابسته‌اند؛ Seed تست این پیش‌نیاز را تضمین می‌کند و تست‌های مدیریتی داده ساخته‌شده را در پایان حذف می‌کنند.

## Phase 5e — کتابخانه رسانه (✅ پیاده‌سازی و راستی‌آزمایی‌شده)

فایل‌های جدید:
- `src/lib/utils/media.ts` — `MAX_MEDIA_BYTES` (۵MB)، `MEDIA_ACCEPT`، برچسب MIME، `formatBytes`، `middleTruncateFilename`.
- `src/lib/media/image-dimensions.ts` — خواندن ابعاد PNG/JPEG/WebP از هدر فایل؛ خطای فرمت ⇒ `null`.
- `src/services/admin-media.service.ts` — `listAdminMedia` (جست‌وجوی نام، فیلتر MIME، صفحه‌بندی ۱۲تایی) و `getMediaUsage`؛ شمارش کاربرد در News/Announcement/Event (فقط `deletedAt: null`)، EducationCategory، `AdminUser.avatarMediaId` و `SiteSettings` (شناسه‌ها و `sectionImages`) با تطبیق شناسه یا URL.
- `src/lib/actions/media.actions.ts` — `uploadMediaAction` و `deleteMediaAction` با `assertAdmin`، `hasPermission(..., "MANAGE_MEDIA")`، `runAuditedWrite` (`MEDIA_UPLOAD`/`MEDIA_DELETE`، entityType `MediaAsset`)، محافظ حذف و پاک‌سازی فایل در خطا.
- `src/components/admin/media-upload.tsx` + `media-card.tsx` — آپلود drag&drop با پیش‌نمایش/اعتبارسنجی کلاینت، کارت رسانه با پیش‌نمایش مودال، کپی نشانی، نمایش کاربرد و غیرفعال‌سازی حذف در حال استفاده.
- `src/app/admin/(panel)/media/page.tsx` — صفحه واقعی با جست‌وجو/فیلتر/صفحه‌بندی/EmptyState و `PermissionDenied`.
- `tests/unit/media.test.ts` — ۷ تست.

فایل‌های ویرایش‌شده:
- `next.config.ts` — `experimental.serverActions.bodySizeLimit: "6mb"` برای آپلود تا ۵ مگابایت.
- `src/lib/storage/config.ts` — `MAX_UPLOAD_BYTES` از `MAX_MEDIA_BYTES` مشترک می‌آید (بدون تغییر مقدار).
- `src/components/admin/panel-nav.ts` — حذف placeholder «کتابخانه رسانه».
- `src/app/admin/(panel)/logs/page.tsx` — افزودن `MEDIA_UPLOAD`/`MEDIA_DELETE` به فیلتر نوع فعالیت.
- `.gitignore` — **مهم:** `storage/` به `/storage/` تغییر کرد چون قبلاً `src/lib/storage/` را هم ignore می‌کرد و آداپتور ذخیره‌سازی در Git ثبت نشده بود؛ اکنون `src/lib/storage/*` ردیابی می‌شود.
- `tests/e2e/global-setup.ts` — `MediaAsset.createIndexes()` و پاک‌سازی رکورد/فایل‌های `e2e-` در ابتدای اجرا.
- `tests/e2e/admin.spec.ts` — describe «کتابخانه رسانه» (۲ تست: چرخه کامل آپلود/اعتبارسنجی/پیش‌نمایش/جست‌وجو/محافظ حذف/حذف/لاگ؛ رد مدیر بدون مجوز).

**راستی‌آزمایی 5e:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۳ فایل / ۱۱۴ تست) · build ✅ · `npm run test:e2e` ✅ (۴۵ تست، ۱٫۲ دقیقه). checkpoint: `17498db7891396aefb81d1f4bf6da98375e0c4f5`.

**تصمیم‌ها/نکات:**
- آپلود از طریق Server Action انجام می‌شود (نه Route Handler جدید) و به همین دلیل `bodySizeLimit` روی ۶MB تنظیم شد؛ اعتبارسنجی واقعی همچنان در `validateMediaUpload` با Magic Bytes انجام می‌شود.
- حذف رسانه حذف نرم رکورد (`deletedAt`) + Audit است و فایل فیزیکی پس از موفقیت Audit حذف می‌شود؛ سرویس‌دهی `/api/media/[...key]` از DB نمی‌خواند و با حذف فایل ۴۰۴ می‌دهد.
- ارجاع‌های محتوای حذف‌نرم‌شده در شمارش کاربرد لحاظ نمی‌شوند تا پس از حذف محتوا تصویر آزاد شود؛ ارجاع به تصویر در `SiteSettings` با `sectionImages` (نشانی متنی) و فیلدهای `*MediaId` هر دو پوشش داده شده تا فاز 5f آماده باشد.
- الگوی E2E: فایل تستی PNG به‌صورت Buffer درون تست است (بدون فایل باینری جدید)؛ نام‌ها با پیشوند `e2e-` تا global-setup بتواند باقی‌مانده را پاک کند.

**محدودیت‌های 5e:** بررسی کاربرد + حذف نرم تراکنشی نیست؛ حذف فایل best-effort است (یتیم‌ماندن فایل در صورت خطا)؛ فقط ذخیره‌سازی محلی؛ بدون بهینه‌سازی/تغییر اندازه/حذف EXIF؛ ابعاد فقط از هدر و در صورت ناشناخته بودن `null`.

## Phase 5f — نمای سایت (✅ پیاده‌سازی و راستی‌آزمایی‌شده)

فایل‌های جدید:
- `src/lib/content/appearance.ts` — `SITE_PALETTES`، `DEFAULT_SITE_NAME`، `PALETTE_META`، `SECTION_IMAGE_LABELS`، `isLibraryImageUrl` (UUID کتابخانه) و `isSafePublicImageUrl`.
- `src/lib/validations/appearance.ts` — `appearanceSchema` (نام ۲..۱۲۰ بدون `<`/`>`/`{}`/کنترل، enum پالت، شناسه‌های رسانه اختیاری معتبر، `sectionImages` فقط URL کتابخانه).
- `src/services/admin-appearance.service.ts` — `getAdminAppearance` (مقادیر فرم + گزینه‌های کتابخانه رسانه و تصاویر انتخاب‌شده قدیمی‌تر از ۲۰۰ مورد اخیر).
- `src/services/public-settings.service.ts` — `getPublicSiteSettings` (cache؛ resolve رسانه‌های غیرحذف‌شده؛ fallback پیش‌فرض/demo).
- `src/lib/actions/appearance.actions.ts` — `updateAppearanceAction`: `assertAdmin` + `MANAGE_APPEARANCE` (فقط SUPER_ADMIN)، اعتبارسنجی، بررسی وجود تصاویر در `MediaAsset`، `runAuditedWrite` با `SETTINGS_UPDATE` و before/after، upsert روی `_id: "site"` با `lastAuditId`/`appliedAuditIds`، revalidate.
- `src/components/admin/appearance-form.tsx` + `media-picker.tsx` — فرم و انتخاب‌گر مودالی کتابخانه رسانه (جست‌وجو، پیش‌نمایش، پاک‌کردن انتخاب).
- `tests/unit/appearance.test.ts` — ۱۱ تست.

فایل‌های ویرایش‌شده:
- `src/app/admin/(panel)/appearance/page.tsx` — صفحه واقعی `force-dynamic` با `PermissionDenied`.
- `src/components/admin/panel-nav.ts` — حذف placeholder «نمای سایت».
- `src/app/admin/(panel)/logs/page.tsx` + `src/components/admin/audit.ts` — افزودن `SETTINGS_UPDATE` به فیلتر و رنگ نشان.
- `src/lib/validations/common.ts` — `zodFieldErrors` مسیر کامل تودرتو (`sectionImages.hero`) را برمی‌گرداند.
- `src/app/globals.css` — پالت‌های `teal`/`amber` (روشن/تیره) فقط با `[data-palette=...]`.
- `src/app/(public)/layout.tsx` — `force-dynamic`، `data-palette`/`data-testid="site-shell"`، metadata پویا (با حفظ کامل OG/Twitter)، ارسال نام/لوگو به هدر/فوتر/منوی موبایل.
- `src/components/layout/logo.tsx`، `site-header.tsx`، `site-footer.tsx`، `mobile-nav.tsx` — نام سایت و لوگوی پویا (نشان SVG پیش‌فرض در نبود لوگو).
- `src/components/home/hero.tsx` + `news-section.tsx` + `fields-section.tsx` + `services-section.tsx` + `src/app/(public)/(home)/page.tsx` — تصویر هیرو/پس‌زمینه و تصاویر شاخص بخش‌ها و تصویر پیش‌فرض خبر.
- `src/app/(public)/news/(list)/page.tsx` + `news/[slug]/page.tsx` — تصویر پیش‌فرض خبر در فهرست/جزئیات/OG.
- `tests/e2e/global-setup.ts` — بازگرداندن تنظیمات نمای سایت به پیش‌فرض در هر اجرا.
- `tests/e2e/admin.spec.ts` — describe «نمای سایت» (۲ تست: چرخه ذخیره/اثر عمومی/محافظ حذف رسانه/لاگ + رد مدیر بدون مجوز؛ پاک‌سازی در `finally`).

**راستی‌آزمایی 5f:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۴ فایل / ۱۲۵ تست) · build ✅ · `npm run test:e2e` ✅ (۴۷ تست، ۱٫۲ دقیقه). checkpoint: `bd0790c7547c110189f522a0bc5e263768175414`.

**تصمیم‌ها/نکات:**
- تغییر پالت فقط از طریق enum و attribute `data-palette` و متغیرهای CSS از پیش تعریف‌شده است؛ هیچ CSS/HTML/JS از ورودی کاربر ذخیره یا تزریق نمی‌شود.
- تصاویر بخش‌ها به‌صورت URL در `sectionImages` ذخیره می‌شوند اما سرور فقط URLهایی را می‌پذیرد که دقیقاً متعلق به یک `MediaAsset` غیرحذف‌شده باشد؛ انتخاب‌گر پنل فقط شناسه/URL کتابخانه را ارسال می‌کند.
- `getPublicSiteSettings` با React `cache` در layout/page/metadata همان درخواست dedupe می‌شود؛ رندر عمومی force-dynamic است تا تغییرات بلافاصله دیده شوند.
- در نبود لوگو/تصویر یا با مقادیر پیش‌فرض، خروجی عمومی دقیقاً مانند قبل است (سازگار با تست‌های عمومی موجود).

**محدودیت‌های 5f:** دسترسی فقط SUPER_ADMIN؛ پالت‌ها محدود به سه enum (بدون رنگ سفارشی)؛ ورود دستی URL تصویر ممکن نیست؛ در demo تنظیمات ثابت/پیش‌فرض است؛ `entityId` نمایش‌داده‌شده برای `SiteSettings` در جدول لاگ تصادفی است (recovery با `_id: "site"` درست کار می‌کند)؛ تصویر OG ثابت است.

## Phase 5g — ویرایشگر متن غنی، پاک‌سازی HTML و صفحات عمومی اطلاعیه‌ها/رویدادها (✅ پیاده‌سازی و راستی‌آزمایی‌شده)

فایل‌های جدید:
- `src/lib/content/rich-text.ts` — فهرست مجاز تگ/ویژگی (`RICH_TEXT_ALLOWED_TAGS`)، `sanitizeRichHtml` (DOMPurify + هوک `target/rel` برای پیوندها)، `richTextToPlainText`، `prepareStoredContent`، `contentTextLength`، `contentToEditorHtml`.
- `src/lib/content/link.ts` — `normalizeLinkHref` (فقط http/https/mailto/tel، `/...` یا `#...`؛ رد `//`، فاصله و اسکیم خطرناک).
- `src/lib/content/public-visibility.ts` — `publicAnnouncementWhere` (شامل فیلتر `expiresAt`)، `publicEventWhere`، `isAnnouncementPublic`.
- `src/lib/content/announcements.ts` — `ANNOUNCEMENT_PRIORITY_META` (از `admin/content-status.ts` بازصادر می‌شود).
- `src/lib/validations/content-format.ts` — `contentFormatRule` + بازصادر `contentTextLength`.
- `src/components/admin/rich-text-editor.tsx` — ویرایشگر Tiptap (`immediatelyRender: false`)، نوار ابزار دسترس‌پذیر، نوار پیوند درون‌خطی با `normalizeLinkHref`.
- `src/services/public-announcements.service.ts` و `src/services/public-events.service.ts` — فهرست/جزئیات عمومی با فیلتر انتشار + انقضا (و خروجی خالی در demo).
- `src/components/content/announcement-card.tsx`، `event-card.tsx`، `content-list-skeleton.tsx`.
- `src/app/(public)/announcements/(list)/page.tsx` + `loading.tsx`، `src/app/(public)/announcements/[slug]/page.tsx`، `src/app/(public)/events/(list)/page.tsx` + `loading.tsx`، `src/app/(public)/events/[slug]/page.tsx`.
- `tests/unit/rich-text.test.ts` (۲۵ تست)، `tests/e2e/rich-content.spec.ts` (۲ تست).

فایل‌های ویرایش‌شده:
- `package.json`/`package-lock.json` — `@tiptap/react@3.35.3`، `@tiptap/starter-kit@3.35.3`، `@tiptap/pm@3.35.3`، `isomorphic-dompurify@4.10.0`.
- `src/lib/validations/news.ts` و `content.ts` — `contentFormat` اختیاری + `superRefine` حداقل ۵۰ کاراکتر بر اساس `contentTextLength`.
- `src/lib/actions/news.actions.ts` و `content.actions.ts` — `prepareStoredContent` پیش از ذخیره، snapshot شامل `contentFormat`.
- `src/services/admin-news.service.ts` و `admin-content.service.ts` — برگرداندن `contentFormat`.
- `src/components/admin/news-form.tsx`، `announcement-form.tsx`، `event-form.tsx` — `Controller` + `RichTextEditor` + ورودی مخفی `contentFormat`.
- `src/app/admin/(panel)/{news,announcements,events}/{new,[id]}/page.tsx` — `contentFormat: "html"` و تبدیل محتوای قدیمی با `contentToEditorHtml` در صفحات ویرایش.
- `src/components/news/news-content.tsx` + `src/app/(public)/news/[slug]/page.tsx` — شاخه html با پاک‌سازی دوباره و `.rich-content`؛ قالب plain بدون تغییر.
- `src/app/globals.css` — استایل `.rte-*` و `.rich-content`.
- `src/content/site.ts`، `src/components/layout/nav-links.tsx`، `src/app/sitemap.ts` — لینک‌های اطلاعیه‌ها/رویدادها و ورودی‌های نقشه سایت.
- `tests/e2e/helpers.ts` (`fillRichContent`) و `tests/e2e/admin.spec.ts` — سازگار کردن سناریوهای `#content` با ویرایشگر غنی.

**راستی‌آزمایی 5g:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۵ فایل / ۱۵۰ تست) · `npm run build` ✅ · `npm run test:e2e` ✅ (۴۹ تست، ۱٫۳ دقیقه). checkpoint: `fbf074197bf92aa4f461e7fafd65dbe53b56a7ac`.

**تصمیم‌ها/نکات:**
- پاک‌سازی HTML هم در نوشتن (Server Action) و هم در رندر (Server Component) انجام می‌شود؛ پیوند خارجی همیشه `target="_blank"` و `rel="noopener noreferrer nofollow"` می‌گیرد و `javascript:`/`data:` حذف می‌شوند.
- قالب داده قدیمی `plain` پیش‌فرض می‌ماند و نمایش آن با `parseContent` قبلی تغییر نکرده است؛ فقط ویرایشگر هنگام باز کردن محتوای قدیمی آن را به HTML معادل تبدیل می‌کند و با `contentFormat: "html"` ذخیره می‌کند.
- فهرست‌های `/announcements` و `/events` در گروه مسیر `(list)` قرار گرفتند تا `loading.tsx` فقط فهرست را بپوشاند و `notFound()` صفحات جزئیات واقعاً پاسخ ۴۰۴ بدهد.
- سرویس‌های عمومی اطلاعیه/رویداد قبل از `connectDB` حالت demo را برمی‌گردانند؛ صفحه در demo حالت خالی نشان می‌دهد.

**محدودیت‌های 5g:** ویرایشگر فقط قالب‌بندی محدود (زیرعنوان ۲/۳، فهرست، نقل‌قول، پیوند، پررنگ/مورب/زیرخط/خط‌خورده) دارد؛ تصویر/جدول/ویدئو داخل متن پشتیبانی نمی‌شود؛ در حالت demo فهرست اطلاعیه‌ها/رویدادها خالی است (fixtureها در Phase 6)؛ جست‌وجوی عمومی روی `contentText` با regex ساده و بدون ایندکس متنی است؛ تبدیل محتوای قدیمی به html در اولین ویرایش برگشت‌پذیر نیست (ولی نمایش یکسان است)؛ آزمون دسترس‌پذیری خودکار (axe) برای ویرایشگر اضافه نشده است.

## Phase 6 — حالت demo فقط‌خواندنی و سازگاری Vercel (✅ پیاده‌سازی و راستی‌آزمایی‌شده)

فایل‌های جدید:
- `src/lib/demo/guard.ts` — `DEMO_READ_ONLY_CODE`، `DEMO_READ_ONLY_MESSAGE`، `DemoReadOnlyError`، `assertNotDemoMode()`، `demoReadOnlyResult()`.
- `src/lib/demo/fixtures.ts` — هویت `DEMO_ADMIN`، دسته‌ها/اخبار/اطلاعیه‌ها/رویدادها/لاگ‌های Audit نمونه قطعی + `getDemoPublicNews/Announcements/Events` + `demoMatchesQuery`.
- `src/components/admin/demo-unavailable.tsx` — وضعیت مشترک بخش‌های غیرفعال پنل در demo (`data-testid="demo-unavailable"`).
- `playwright.demo.config.ts`، `scripts/run-demo-e2e.mjs` — بیلد و E2E حالت demo روی پورت ۳۲۰۰ بدون `MONGODB_URI` (`npm run test:e2e:demo`).
- `tests/unit/demo.test.ts` (۱۵ تست)، `tests/unit/demo-actions.test.ts` (۵ تست)، `tests/e2e-demo/demo.spec.ts` (۱۳ تست).

فایل‌های ویرایش‌شده:
- `src/lib/validations/common.ts` — `code?: string` اختیاری در شاخه خطای `ActionResult`.
- `src/services/news.service.ts`، `public-announcements.service.ts`، `public-events.service.ts`، `admin-news.service.ts`، `src/app/sitemap.ts` — شاخه‌های demo با fixture؛ داشبورد `total=6, published=5, drafts=1, featured=1, recentActivityCount=6`.
- `src/lib/auth/session.ts` — `getAdmin()` در demo هویت `DEMO_ADMIN` را بدون `auth()`/`connectDB()` برمی‌گرداند؛ `src/proxy.ts` عبور `/admin/*` در demo بدون کوکی؛ `src/lib/auth/index.ts` `authorize()` در demo فوراً `null`.
- `src/app/admin/login/page.tsx` — صفحه اطلاع‌رسانی `demo-login-notice` به‌جای فرم ورود.
- `src/components/admin/admin-shell.tsx`، `src/app/admin/(panel)/layout.tsx`، `src/app/admin/(panel)/dashboard/page.tsx` — پوسته/داشبورد فقط‌خواندنی (بنر `demo-readonly-banner`، بج، حذف زنگ/منوی حساب/خروج/دکمه ایجاد، میانبرهای عمومی).
- ۲۳ صفحه غیر داشبورد `src/app/admin/(panel)/**/page.tsx` — شاخه زودهنگام `isDemoMode()` و رندر `DemoUnavailable` پیش از هر سرویس/صلاحیت (`settings` همچنان `ComingSoon` بدون DB است).
- ۹ فایل `src/lib/actions/*.actions.ts` — مسدودسازی زودهنگام همه ۲۸ اکشن نوشتنی/احراز هویت؛ پاسخ یکنواخت `{ ok:false, code:"DEMO_READ_ONLY", message }` (۲۷ اکشن)، `logoutAction` هدایت به `/admin/login`، `getUnreadNotificationCountAction` مقدار `{ count: 0 }` بدون DB.
- `src/app/api/media/[...key]/route.ts` — در demo همیشه ۴۰۴ بدون خواندن storage؛ `src/lib/storage/local.ts` — `assertNotDemoMode()` در `save/delete`؛ `src/lib/audit/engine.ts` — `assertNotDemoMode()` در `beginPendingAudit`/`writeStandaloneAudit` پیش از `connectDB()`.

**راستی‌آزمایی Phase 6:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۷ فایل / ۱۷۰ تست) · بیلد demo بدون `MONGODB_URI` ✅ · `npm run test:e2e:demo` ✅ (۱۳ تست، ۱۰٫۸ ثانیه) · `npm run build` محلی ✅ · `npm run test:e2e` ✅ (۴۹ تست، ۱٫۳ دقیقه). checkpoint کد: `8740b3f93defff4a20f491d834c03c4048e4b34c`.

**تصمیم‌ها/نکات:**
- `getAdmin()` در demo یک هویت مصنوعی بدون مجوز برمی‌گرداند تا `requireAdmin`/`assertAdmin` موجود بدون تغییر کار کنند؛ مسدودسازی واقعی در لایه اکشن‌ها/سرویس‌ها/Storage/Audit است.
- همه اکشن‌های نوشتنی در `guard()` زودهنگام یا ابتدای تابع پیش از parse/خواندن FormData پاسخ یکنواخت می‌دهند؛ تست‌های unit ماژول‌های Auth/DB را mock کرده‌اند تا هر تماس ناخواسته خطا دهد.
- `/api/auth/*` در demo نشست ایجاد نمی‌کند (`authorize` → `null`)؛ POST مستقیم به callback اعتبارنامه هم در E2E بررسی شد.
- `npm run test:e2e:demo` پوشه `.next` را با خروجی demo بازنویسی می‌کند؛ برای E2E محلی بعدی باید دوباره `npm run build` اجرا شود.

**محدودیت‌های Phase 6:** فقط‌خواندنی بودن برنامه‌سطح است و دیتابیس در demo اصلاً متصل نمی‌شود؛ مسیر Auth.js برای اجرا `AUTH_SECRET` می‌خواهد (صفحات سایت/پنل demo مستقل از آن‌اند)؛ `/admin/settings` در demo صفحه «به‌زودی» است نه `DemoUnavailable`؛ آزمون E2E demo فقط دسکتاپ است و آزمون اختصاصی a11y ندارد؛ تاریخ‌های fixture ثابت‌اند (انقضای اطلاعیه کارگاه ۲۰۳۰‑۱۲‑۳۱)؛ کتابخانه رسانه/کاربران/اعلان‌ها/گزارش‌ها در demo داده واقعی ندارند.

## Phase 7 — QA نهایی، مستندسازی و تحویل (✅ پیاده‌سازی، راستی‌آزمایی و commit شده)

فایل‌های کد/تست ویرایش‌شده:
- `src/components/admin/admin-shell.tsx` — لینک پرش «رفتن به محتوای اصلی»، `<main id="admin-main" tabIndex={-1}>` (قبلاً پنل landmark اصلی نداشت)، مدیریت فوکوس کشوی موبایل (فوکوس دکمه بستن، تله Tab، Escape، بازگردانی فوکوس، قفل اسکرول بدنه) و `aria-controls`/`id`.
- `src/app/(public)/(home)/page.tsx` — `metadata.alternates.canonical = "/"`؛ `src/app/(public)/news|announcements|events/[slug]/page.tsx` — `openGraph.url`؛ `src/app/(public)/fields/[slug]/page.tsx` — `robots: { index: false }` برای metadata «پیدا نشد».
- `src/components/news/news-image.tsx` — پراپ‌های اختیاری `width`/`height` (پیش‌فرض ۱۲۰۰×۶۷۵) برای کاهش CLS.
- `tests/e2e/qa.spec.ts` (جدید، ۶ تست) — سربرگ‌های امنیتی + `no-store` برای `/admin/login` + نبود `X-Powered-By`؛ canonical/OG/`og:url`/`og:image`/twitter و `noindex` پنل؛ کارکرد لینک پرش با کیبورد در صفحه اصلی و پنل؛ ممیزی سبک a11y (alt تصاویر، نام دسترس‌پذیر لینک/دکمه‌های قابل‌مشاهده، برچسب کنترل‌های فرم، id یکتا، یک `h1`) روی ۶ صفحه عمومی/ورود و ۵ صفحه پنل؛ بررسی `prefers-reduced-motion`.
- `tests/e2e-demo/demo.spec.ts` — ۲ تست QA جدید (canonical/OG/alt/لینک پرش در سایت demo و `<main id="admin-main">` + لینک پرش در پنل demo) → مجموع ۱۵ تست demo.

مستندات:
- `README.md` — بازنویسی کامل فارسی (امکانات، پیش‌نیازها، راه‌اندازی، حالت‌ها، متغیرهای محیطی، اسکریپت‌ها، آزمون‌ها، معماری، استقرار، امنیت و محدودیت‌های صادقانه).
- `docs/deployment.md` (جدید) — استقرار Vercel با `APP_MODE=demo` (جدول env، نیاز `AUTH_SECRET` فقط برای `/api/auth/*`، نبود `MONGODB_URI`، تصاویر همیشه ۴۰۴، build-time بودن `NEXT_PUBLIC_SITE_URL`)؛ استقرار VPS با `APP_MODE=local` (MongoDB standalone، دیسک پایدار `storage/uploads`، Nginx/systemd، پشتیبان‌گیری mongodump + uploads، به‌روزرسانی، چک‌لیست و عیب‌یابی)؛ تصریح این‌که حالت local روی Vercel پشتیبانی نمی‌شود.
- `docs/security.md` (جدید) — کنترل‌های احراز هویت/نشست (Argon2id، محدودسازی ۵/۱۵دقیقه شناسه و ۲۰/۱۵دقیقه IP، `tokenVersion`، الزام تغییر رمز، محافظت SUPER_ADMIN، `proxy.ts` فقط check کوکی)، ورودی/خروجی (zod، DOMPurify + فهرست مجاز و `rel="noopener noreferrer nofollow"`، `escapeRegExp`)، رسانه (Magic Bytes، ۵MB، UUID، path traversal، هدرهای `/api/media`)، دفاع در عمق demo، سربرگ‌ها/SEO.
- immutability صادقانه در `docs/security.md`: `AuditLog` فقط application-level است (pre-hookهای `save`/`delete*`/`replace*`/`updateMany`/`updateOne`/`findOneAndUpdate`؛ فقط فیلدهای `status/committedAt/recoveredAt/lastError/attempts/updatedAt` با `$inc` مجاز روی `attempts`)؛ MongoDB هیچ نقش/مجوز collection-level ایجاد نمی‌کند و دسترسی مستقیم می‌تواند تغییر/حذف کند؛ standalone تراکنش ندارد؛ `recoverPendingAudits` زمان‌بند/CLI خودکار ندارد و فقط `COMMITTED` در پنل نمایش داده می‌شود؛ پیشنهاد جداسازی کاربر DB/خارجی WORM مستند شد ولی پیاده نشد.
- `docs/project-architecture.md` و `docs/implementation-progress.md` به‌روزرسانی شدند.

**راستی‌آزمایی Phase 7 (۲۰۲۶‑۱۲‑۲۶):** `npm run typecheck` ✅ · `npm run lint` ✅ · `npm test` ✅ (۱۷ فایل / ۱۷۰ تست) · `npm run build` محلی ✅ · `npm run test:e2e` ✅ (۵۵ تست، ۱٫۳ دقیقه) · `npm run test:e2e:demo` ✅ (بیلد demo بدون `MONGODB_URI` + ۱۵ تست، ۱۱٫۴ ثانیه) · build نهایی محلی ✅ · `npm audit --omit=dev` ✅ (۰ آسیب‌پذیری). checkpoint کد: `1e37b13a3219b0d8a449b58498b3a7f59f1eef2c` (commit مستندات پس از آن).

**محدودیت‌های Phase 7:** ممیزی a11y سبک/خودنوشته و بدون axe-core یا screen reader است؛ ممیزی امنیتی pen-test مستقل نیست؛ CSP سراسری و HSTS در برنامه تنظیم نشده‌اند (CSP فقط روی `/api/media/*`؛ HSTS در پراکسی/Vercel)؛ `getClientIp` به بازنویسی معتمد `X-Forwarded-For` وابسته است؛ `npm audit` فقط وابستگی‌های production بررسی شد (dev جدا ثبت نشد)؛ `NEXT_PUBLIC_SITE_URL` در زمان build درج می‌شود؛ محدودیت‌های قبلی (demo برنامه‌سطح، fixture تاریخ ثابت ۲۰۳۰‑۱۲‑۳۱، `/admin/settings` «به‌زودی»، E2E demo فقط دسکتاپ، نبود حذف واقعی کاربر، ۲۰۰ بودن `notFound()` در `(panel)`، نبود اعلان حساب/ایمیل/بازیابی رمز، جست‌وجوی regex ساده، تراکنشی نبودن محافظ حذف رسانه/حذف best-effort فایل) به قوت خود باقی‌اند.

## تصمیم‌های معماری (برای بازبینی)

1. **خروج از حساب** فقط در فوتر سایدبار/کشو ماند (نه در منوی حساب) تا نام دسترس‌پذیر «خروج از حساب» همیشه visible باشد (E2E بدون باز کردن منو روی آن کلیک می‌کند). اگر DeepSeek می‌خواهد خروج را در منوی حساب ببرد، باید `admin.spec.ts` را هم تغییر دهد (باز کردن منو قبل از کلیک).
2. آیتم‌های placeholder **لینک هستند** (به صفحه «به‌زودی» می‌روند) نه غیرفعال — رضایت‌بخش‌تر و صادقانه؛ اگر نیاز به aria-disabled واقعی است، تغییر آسان است.
3. جمع‌کردن سایدبار بدون persist (فقط state) — عمداً ساده برای پرهیز از hydration ناسازگاری.
4. مسیر‌نما از `pathname` مشتق می‌شود (بدون prop از صفحات) — برای `/admin/news/<id>` برچسب «مدیریت اخبار» می‌دهد (دقیق‌تر می‌شود اگر صفحات برچسب اختصاصی بدهند).

## اقدامات بعدی پیشنهادی (به ترتیب)

1. **فازهای ۱ تا ۷ کامل و commit شده‌اند.** Phase 6 checkpoint کد `8740b3f93defff4a20f491d834c03c4048e4b34c`؛ Phase 7 checkpoint کد `1e37b13a3219b0d8a449b58498b3a7f59f1eef2c` (مستندات در commit بعدی). همه راستی‌آزمایی‌های نهایی سبز: typecheck/lint/۱۷۰ unit/۵۵ E2E محلی/۱۵ E2E demo/build/بیلد demo بدون `MONGODB_URI`/`npm audit --omit=dev` (۰).
2. کارهای اختیاری آینده (خارج از دامنه فعلی): افزودن CSP سراسری با nonce و HSTS در لایه استقرار، اجرای زمان‌بند/CLI برای `recoverPendingAudits`، جداسازی دسترسی DB برای AuditLog در صورت ارتقا به MongoDB با نقش‌های سفارشی، حذف واقعی کاربر، اعلان حساب/ایمیل و بازیابی رمز، ایندکس متنی جست‌وجو، و آزمون اختصاصی axe برای ویرایشگر.

## خطاهای شناخته‌شده / محدودیت‌ها

- Phase 4a enforcement فقط در لایه `(panel)` و اکشن‌های خبر است. ماژول‌های آینده باید از همان الگو (`assertAdmin()` بدون پرچم + branch در wrapper) استفاده کنند. اکشن‌های `user.actions.ts` از `guard()` با الگوی مشابه استفاده می‌کنند.
- `AuditLog` immutability فقط application-level است (pre-hookهای Mongoose) — در `docs/security.md` صادقانه مستند شده است (بدون نقش/مجوز سطح دیتابیس؛ `recoverPendingAudits` بدون زمان‌بند خودکار).
- صفحات `(panel)` به‌دلیل `loading.tsx` استریم می‌شوند؛ `notFound()` در این صفحات وضعیت 200 برمی‌گرداند (نه 404) ولی UI not-found + `noindex` رندر می‌شود. تست‌های E2E نباید کد وضعیت 404 را assert کنند برای این صفحات.
- حذف واقعی کاربر در Phase 4b پیاده نشده (عمداً)؛ فقط غیرفعال‌سازی (`isActive`) موجود است.
- ستون‌های «تصویر/آخرین ورود/فعالیت» در فهرست کاربران هنوز کامل نیست.
- سایت عمومی حوزه‌ها/خدمات را از DB می‌خواند (Phase 5d)؛ داده‌های ثابت `fields.ts`/`SERVICES` فقط در حالت demo یا fallbackهای خارج از چیدمان عمومی (مثل `not-found`) استفاده می‌شوند.
- حالت demo (Phase 6): فقط‌خواندنی بودن در سطح برنامه است (نه سطح دیتابیس) و در demo هیچ اتصال/نوشتنی به MongoDB/FS/Audit رخ نمی‌دهد؛ Auth.js برای مسیر `/api/auth/*` به `AUTH_SECRET` نیاز دارد؛ تاریخ‌های fixture ثابت (۲۰۳۰‑۱۲‑۳۱ برای انقضای یک اطلاعیه)؛ `/admin/settings` صفحه «به‌زودی» دارد؛ E2E demo فقط دسکتاپ و بدون a11y است.
- کتابخانه رسانه (Phase 5e): محافظ حذف با بررسی کاربرد سرویس انجام می‌شود اما تراکنشی با ایجاد ارجاع هم‌زمان نیست؛ حذف فایل فیزیکی پس از Audit best-effort است؛ فقط ذخیره‌سازی محلی پشتیبانی می‌شود؛ آپلود به `experimental.serverActions.bodySizeLimit = "6mb"` وابسته است؛ بهینه‌سازی/تغییر اندازه/EXIF انجام نمی‌شود.
- نمای سایت (Phase 5f): فقط SUPER_ADMIN؛ پالت‌ها سه enum ثابت (بدون رنگ سفارشی)؛ تصاویر فقط از کتابخانه رسانه (بدون URL دستی)؛ در demo مقدارهای پیش‌فرض ثابت؛ `entityId` جدول لاگ برای `SiteSettings` تصادفی است؛ تصویر OG ثابت `og-cover.png` است.
- محتوای غنی (Phase 5g): ویرایشگر فقط قالب‌بندی محدود دارد (بدون تصویر/جدول/ویدئو درون متن)؛ محتوای قدیمی در اولین ویرایش به `html` تبدیل می‌شود؛ در demo فهرست اطلاعیه‌ها/رویدادها خالی است (fixture در Phase 6)؛ جست‌وجوی عمومی روی `contentText` با regex ساده است؛ آزمون a11y خودکار ویرایشگر اضافه نشده است.