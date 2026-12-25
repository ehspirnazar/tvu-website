# پیشرفت پیاده‌سازی — TVU Website v2

> سند زنده. هر مدل (DeepSeek یا Qwen) باید قبل از هر کار این سند + `git status` + آخرین commitها را بخواند و از نقطه دقیق باقی‌مانده ادامه دهد.

## وضعیت لحظه‌ای

- **تاریخ:** ۲۰۲۶‑۱۲‑۲۶
- **فاز فعلی:** Phase 7 (QA نهایی، مستندسازی و تحویل) ✅ تکمیل. پروژه (فازهای ۱ تا ۷) کامل و تحویل‌شده است.
- **شاخه:** `main`
- **checkpoint فازهای ۱–۲:** `b542e43995a88b6bd3d1cbcb787fb45dbbd79ec9`
- **checkpoint فاز ۳:** `332b1ed93092785bb4c4002bdc9e8f33ac96d722`
- **checkpoint Phase 4a:** `90ee3da973f9c41c96751db4a0bf36a85e9bada6`
- **checkpoint Phase 4b:** `33bd4eb`
- **checkpoint Phase 5a:** `c94eb163856c51bdb8c13dd3189b7d406bf74071`
- **checkpoint Phase 5b:** `93d65680f972784b128feae8f016b51c9db41adf`
- **checkpoint Phase 5c:** `7ae41eeb0c54c39e07216e43e8f5bf50b63c41dc`
- **checkpoint Phase 5d:** `8579482a52cb241ade900790bd243811946ea3ff`
- **checkpoint Phase 5e:** `17498db7891396aefb81d1f4bf6da98375e0c4f5`
- **checkpoint Phase 5f:** `bd0790c7547c110189f522a0bc5e263768175414`
- **checkpoint Phase 5g:** `fbf074197bf92aa4f461e7fafd65dbe53b56a7ac`
- **checkpoint Phase 6 (کد):** `8740b3f93defff4a20f491d834c03c4048e4b34c`
- **checkpoint Phase 7 (کد):** `1e37b13a3219b0d8a449b58498b3a7f59f1eef2c`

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

## فاز ۵ — CMS کامل ⏳ در حال انجام

### Phase 5a — گردش کاری خبر (UI) ✅ تکمیل و راستی‌آزمایی‌شده

- `src/components/admin/news-workflow-panel.tsx` — پنل گردش کاری در صفحه ویرایش خبر: نمایش وضعیت (`data-testid="news-status"`)، دکمه «ارسال برای بررسی» (نویسنده/مدیر ارشد در DRAFT/REJECTED)، دکمه‌های «تأیید و انتشار»/«درخواست اصلاح»/«رد خبر» (بررسی‌کننده در PENDING_REVIEW) با مودال یادداشت اجباری (حداقل ۳ کاراکتر) و نمایش یادداشت بررسی‌کننده. همه قواعد سمت سرور در اکشن‌ها دوباره بررسی می‌شوند؛ پرچم‌ها فقط UI را کنترل می‌کنند.
- `src/lib/actions/news.actions.ts` — `reviewNewsAction`: برای REJECT/REQUEST_CHANGES یادداشت (حداقل ۳ کاراکتر) الزامی شد (سمت سرور).
- `src/services/admin-news.service.ts` — `getAdminNewsById` حالا `authorId`, `status`, `submittedAt`, `reviewedAt`, `reviewNote`, `publishedAt`, `reviewedBy` را برمی‌گرداند.
- صفحه ویرایش خبر: Badge وضعیت + پنل گردش کاری + برای غیرمالک فرم ویرایش نمایش داده نمی‌شود (Alert رد)، `notice` برای خبر PENDING_REVIEW/REJECTED («با ذخیره به پیش‌نویس برمی‌گردد»).
- `src/components/admin/news-form.tsx` — prop اجباری `canPublish` (گزینه PUBLISHED فقط برای دارندگان مجوز انتشار؛ AUTHOR فقط پیش‌نویس؛ سرور هم بررسی می‌کند) + prop اختیاری `notice`.
- Seedهای E2E: `e2e-author` (AUTHOR / `Author-Test-Pass-1`) و `e2e-editor` (EDITOR / `Editor-Test-Pass-1`).
- تست E2E «گردش کاری خبر»: نویسنده می‌سازد و ارسال می‌کند (بدون گزینه انتشار)؛ ویرایشگر (کانتکست جدا) درخواست اصلاح با یادداشت می‌دهد (فرم ویرایش برای غیرمالک مخفی است)؛ نویسنده یادداشت را می‌بیند، عنوان را ویرایش و دوباره ارسال می‌کند؛ ویرایشگر تأیید و منتشر می‌کند؛ نمایش عمومی؛ ثبت هر سه رویداد در لاگ.

**راستی‌آزمایی 5a:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۰ فایل / ۸۵ تست) · `npm run build` ✅ · `npm run test:e2e` ✅ (**۳۸ تست**، ۴۱.۶ ثانیه).

### Phase 5b — اعلان‌ها ✅ تکمیل و راستی‌آزمایی‌شده

- `src/services/notifications.service.ts` — سرویس اعلان: درج best-effort (`insertNotifications` با catch و log؛ شکست اعلان عملیات اصلی Auditشده را ناموفق نمی‌کند)، `notifyNewsSubmitted` (به همه بررسی‌کنندگان فعال دارای `canReviewContent("NEWS")` به‌جز اقدام‌کننده)، `notifyNewsReviewed` (APPROVE → `NEWS_PUBLISHED`، REJECT → `NEWS_REJECTED`، REQUEST_CHANGES → `CHANGES_REQUESTED`؛ برای نویسنده؛ خود-اعلان ساخته نمی‌شود)، `listNotifications` (صفحه‌بندی ۱۵تایی + فیلتر خوانده‌نشده + unreadCount + نام actor)، `countUnreadNotifications`، `markNotificationRead` و `markAllNotificationsRead` (همیشه با فیلتر `recipientId` → بدون دسترسی به اعلان دیگران).
- `src/lib/actions/notification.actions.ts` — `getUnreadNotificationCountAction` (برای polling؛ بدون نشست `ok:false`)، `markNotificationReadAction`، `markAllNotificationsReadAction`.
- `src/components/admin/notification-bell.tsx` — زنگ نوار بالا: polling هر ۳۰ ثانیه فقط وقتی تب نمایان است + بازخوانی هنگام focus/visibilitychange/رویداد `notifications:changed`؛ Badge فارسی `data-testid="notification-badge"`؛ aria-label و title وضعیت خوانده‌نشده را با متن و رنگ منتقل می‌کنند.
- `src/components/admin/notification-actions.tsx` — دکمه‌های «خوانده شد» و «خواندن همه» با `router.refresh()` + dispatch رویداد همگام‌سازی + توست.
- `src/components/admin/notification-meta.ts` — برچسب/رنگ نوع اعلان‌ها.
- `src/app/admin/(panel)/notifications/page.tsx` — صفحه واقعی اعلان‌ها: فیلتر همه/خوانده‌نشده، کارت‌های خوانده‌نشده با نشانگر `data-unread`، لینک «مشاهده» به خبر، صفحه‌بندی، EmptyState.
- `src/lib/actions/news.actions.ts` — emit اعلان پس از `runAuditedWrite` در `submitNewsForReviewAction` و `reviewNewsAction` (+ `revalidatePath("/admin/notifications")`).
- `panel-nav.ts` — placeholder از «اعلان‌ها» برداشته شد؛ `admin-shell.tsx` زنگ قدیمی با `NotificationBell` جایگزین شد.
- E2E: `tests/e2e/global-setup.ts` پاک‌سازی هدفمند اعلان‌های حساب‌های تستی؛ تست گردش کاری گسترش یافت (زنگ ویرایشگر پس از ارسال = ۱؛ زنگ نویسنده پس از درخواست اصلاح = ۱؛ مشاهده یادداشت در صفحه اعلان‌ها؛ «خوانده شد»؛ اعلان انتشار + فیلتر خوانده‌نشده + «خواندن همه»).
- **محدودیت‌ها:** اعلان‌ها تراکنشی با Audit نیستند (best-effort پس از commit)؛ نوع `NEWS_APPROVED` فعلاً استفاده نمی‌شود چون تأیید در گردش فعلی همان انتشار است؛ اعلان‌های حساب کاربری (`ACCOUNT_CREATED`/`PERMISSIONS_CHANGED`/`ACCOUNT_DISABLED`) هنوز emit نمی‌شوند (در گام‌های بعدی در صورت نیاز).

**راستی‌آزمایی 5b:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۰ فایل / ۸۵ تست) · `npm run build` ✅ · `npm run test:e2e` ✅ (**۳۸ تست**، ۴۹.۸ ثانیه).

### Phase 5c — CRUD اطلاعیه‌ها و رویدادها ✅ تکمیل و راستی‌آزمایی‌شده

- `src/lib/content/kinds.ts` — تعریف مشترک `announcements`/`events` (بخش مجوز `ANNOUNCEMENTS`/`EVENTS`، entityType اکشن/لاگ، برچسب فارسی و مسیر مدیریت).
- `src/lib/validations/content.ts` — `announcementSchema` (اولویت از `ANNOUNCEMENT_PRIORITIES`، سنجاق، انقضای اختیاری معتبر، وضعیت DRAFT/PUBLISHED، تصویر امن شامل `/api/media/…`) و `eventSchema` (شروع الزامی، پایان اختیاری و بعد از شروع، مکان اختیاری).
- `src/services/admin-content.service.ts` — سرویس مشترک لیست/جزئیات با تبدیل صریح مدل؛ جست‌وجو با `escapeRegExp`، فیلتر وضعیت، صفحه‌بندی ۱۰تایی، lookup نام کاربران ایجاد/ویرایش/بررسی.
- `src/lib/actions/content.actions.ts` — `createEntryAction`/`updateEntryAction`/`deleteEntryAction` (حذف نرم) + `submitEntryForReviewAction`/`reviewEntryAction` با همان الگوی guard/Audit/اعلان خبر: کنترل مجوز با `canCreateContent`/`canEditContent`/`canDeleteContent`/`canReviewContent`/`canPublishContent`، جلوگیری از انتشار مستقیم توسط AUTHOR، یادداشت اجباری (≥۳ کاراکتر) برای رد/درخواست اصلاح، snapshot سبک با hash محتوا در Audit.
- `src/components/admin/content-workflow-panel.tsx` — جایگزین `news-workflow-panel.tsx` و پشتیبان هر سه بخش خبر/اطلاعیه/رویداد (وضعیت `data-testid="news-status"` برای خبر و `content-status` برای اطلاعیه/رویداد).
- `src/components/admin/announcement-form.tsx` + `event-form.tsx` — فرم‌های react-hook-form + zod؛ تبدیل زمان ISO↔محلی در effect سمت کلاینت برای جلوگیری از ناسازگاری SSR/هیدریشن و درست بودن منطقه زمانی کاربر.
- صفحات مدیریت: `/admin/announcements` (فهرست، جست‌وجو، فیلتر وضعیت، صفحه‌بندی، اولویت/سنجاق/انقضا)، `/admin/announcements/new`، `/admin/announcements/[id]`، و معادل‌های `/admin/events*` (شروع/پایان/مکان، تاریخ جلالی). `panel-nav.ts` از placeholder خارج شد.
- اعلان‌ها: انواع جدید `ANNOUNCEMENT_SUBMITTED/PUBLISHED/REJECTED` و `EVENT_SUBMITTED/PUBLISHED/REJECTED` در enum/برچسب‌ها؛ سرویس اعلان تعمیم یافت (`notifyContentSubmitted`/`notifyContentReviewed`) و wrappers خبر حفظ شدند؛ emit پس از submit/review با کارکرد best-effort.
- `src/lib/utils/datetime.ts` — `toLocalInput`/`localInputToIso`.
- تست‌ها: `tests/unit/content.test.ts` (۱۲ تست: اسکیماها، datetime، kind) → مجموع ۹۷ تست؛ ۲ تست E2E جدید: گردش کاری اطلاعیه (نویسنده→ویرایشگر، اعلان‌ها، لاگ) و چرخه رویداد (ایجاد/جست‌وجو/ویرایش/حذف نرم/لاگ).

**راستی‌آزمایی 5c:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۱ فایل / ۹۷ تست) · `npm run build` ✅ · `npm run test:e2e` ✅ (**۴۰ تست**، ۵۲٫۶ ثانیه).

**محدودیت‌ها:** صفحات عمومی `/announcements` و `/events` هنوز ساخته نشده‌اند (در گام تجمیع عمومی فاز 5d بررسی می‌شود)؛ فرم‌های اطلاعیه/رویداد فعلاً متن ساده (`contentFormat: "plain"`) ذخیره می‌کنند تا Tiptap در 5g؛ `expiresAt` در سمت عمومی اعمال نمی‌شود چون هنوز صفحه عمومی وجود ندارد.

### Phase 5d — حوزه‌های آموزشی و لینک‌های سریع + تجمیع عمومی ✅ تکمیل و راستی‌آزمایی‌شده

- `src/lib/validations/taxonomy.ts` — `educationCategorySchema` (عنوان/اسلاگ/خلاصه/توضیحات، `skills` به‌صورت متن چندخطی یا جداشده با ویرگول و تبدیل با `parseSkills` به آرایه یکتا، `icon` از enum، `imageRule` مشترک با خبر، ترتیب صحیح نامنفی) و `quickLinkSchema` (نشانی فقط http/https معتبر؛ `hostFromHref` دامنه را سمت سرور از `new URL(href).host` استخراج می‌کند).
- `src/services/admin-taxonomy.service.ts` — `listAdminCategories`/`getAdminCategoryById` و `listAdminQuickLinks`/`getAdminQuickLinkById` مرتب‌شده بر اساس `order` سپس `createdAt`.
- `src/lib/actions/taxonomy.actions.ts` — `create/update/delete` و `setCategoryActiveAction`/`setQuickLinkActiveAction` با `assertAdmin`، مجوز `MANAGE_EDUCATION` برای دسته‌های آموزشی و `MANAGE_QUICK_LINKS` برای لینک‌های سریع، `runAuditedWrite` (entityType‌های `EducationCategory`/`QuickLink`)، تشخیص slug تکراری (`exists`/`isDuplicateKeyError`)، حذف قطعی (مدل‌ها `deletedAt` ندارند؛ سابقه در AuditLog می‌ماند) و revalidate مسیرهای عمومی/پنل.
- فرم‌ها و صفحات مدیریت: `category-form.tsx` + `quick-link-form.tsx` (react-hook-form/zod، ساخت خودکار slug، پیش‌نمایش آیکون/تصویر، انتخاب آیکون از enum)، `active-toggle.tsx`، `delete-taxonomy-button.tsx`، `permission-denied.tsx`، `taxonomy-meta.ts`؛ صفحات `/admin/categories` (فهرست/جدید/[id]) و `/admin/quick-links` (فهرست/جدید/[id]) و حذف placeholder هر دو از `panel-nav.ts`.
- تجمیع عمومی: `src/services/public-content.service.ts` (`getPublicFields`/`getPublicFieldBySlug` فقط `isActive: true` با مرتب‌سازی `order asc, createdAt asc`؛ `getPublicServices`؛ fallback به داده ثابت فقط در `isDemoMode()`) + انواع مشترک `src/lib/content/public-types.ts`. صفحه اصلی، هدر/فوتر/منوی موبایل/منوی سامانه‌ها، صفحه `/fields/[slug]` (اکنون `force-dynamic` و DBمحور با پشتیبانی تصویر) و `sitemap.ts` از همین سرویس می‌خوانند؛ حالت خالی برای هر دو بخش نمایش داده می‌شود.
- Seed: `scripts/seed.ts` و `tests/e2e/global-setup.ts` دسته‌های آموزشی (از `FIELDS`، شامل `ict`) و ۶ لینک سریع فعال (از `SERVICES`) را به‌صورت idempotent (`$setOnInsert`) می‌سازند.
- تست‌ها: `tests/unit/taxonomy.test.ts` (۱۰ تست: اسکیماها، `parseSkills`، `hostFromHref`) → مجموع ۱۰۷ تست؛ ۳ تست E2E جدید در describe «حوزه‌های آموزشی و لینک‌های سریع» (چرخه دسته با slug تکراری/نمایش عمومی/غیرفعال‌سازی→۴۰۴/حذف/لاگ، چرخه لینک با استخراج دامنه/نمایش در خدمات/حذف از سایت عمومی/لاگ، و رد دسترسی مدیر بدون مجوز).

**راستی‌آزمایی 5d:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۲ فایل / ۱۰۷ تست) · `npm run build` ✅ · `npm run test:e2e` ✅ (**۴۳ تست**، ۵۹٫۸ ثانیه). checkpoint: `8579482a52cb241ade900790bd243811946ea3ff`.

**محدودیت‌ها:** `MANAGE_CATEGORIES` هنوز برای UI دسته‌بندی اخبار (`NewsCategory`) استفاده نمی‌شود و برای آینده رزرو است؛ صفحات عمومی `/announcements` و `/events` همچنان ساخته نشده‌اند؛ در حالت demo همچنان از داده ثابت `FIELDS`/`SERVICES` استفاده می‌شود.

### Phase 5e — کتابخانه رسانه ✅ تکمیل و راستی‌آزمایی‌شده

- `src/lib/media/image-dimensions.ts` — خواندن ابعاد PNG/JPEG/WebP از هدر فایل (بدون رمزگشایی کامل؛ در صورت نامشخص بودن `null`)؛ `src/lib/utils/media.ts` — ثابت‌های مشترک کلاینت/سرور (`MAX_MEDIA_BYTES`، `MEDIA_ACCEPT`، برچسب MIME)، `formatBytes` و `middleTruncateFilename` (کوتاه‌سازی از میانه با حفظ پسوند).
- `src/services/admin-media.service.ts` — فهرست با جست‌وجوی نرمال‌شده (`escapeRegExp`)، فیلتر MIME، صفحه‌بندی ۱۲تایی، نام بارگذارنده و شمارش کاربرد هر تصویر در خبر/اطلاعیه/رویداد (بدون موارد حذف‌نرم‌شده)، حوزه آموزشی، تصویر نمایه کاربران و تنظیمات سایت (`logoMediaId`/`heroImageMediaId`/`defaultNewsImageMediaId`/`sectionImages`) — هم با ارجاع شناسه و هم نشانی URL.
- `src/lib/actions/media.actions.ts` — `uploadMediaAction`: کنترل `MANAGE_MEDIA`، سقف ۵ مگابایت، اعتبارسنجی Magic Bytes/MIME با `validateMediaUpload`، محاسبه SHA-256 و ابعاد، ذخیره امن با `getStorageAdapter().save` و ثبت `MediaAsset` + Audit `MEDIA_UPLOAD` با `runAuditedWrite` (پاک‌سازی فایل در صورت شکست DB). `deleteMediaAction`: کنترل مجوز و `isObjectId`، محافظ حذف با `getMediaUsage`، حذف نرم + Audit `MEDIA_DELETE`، سپس حذف فایل ذخیره‌سازی (best-effort).
- `src/components/admin/media-upload.tsx` (کشیدن‌ورها کردن/انتخاب فایل، پیش‌نمایش محلی، اعتبارسنجی سمت کلاینت و نمایش خطای سرور)، `media-card.tsx` (پیش‌نمایش مودال با متادیتا/نشانی/کاربرد، کپی نشانی، وضعیت استفاده و غیرفعال‌سازی حذف برای رسانه در حال استفاده + تأیید حذف).
- `src/app/admin/(panel)/media/page.tsx` — صفحه واقعی کتابخانه با جست‌وجو/فیلتر نوع/صفحه‌بندی/EmptyState؛ رد دسترسی بدون مجوز با `PermissionDenied`؛ حذف placeholder از `panel-nav.ts`؛ افزودن `MEDIA_UPLOAD`/`MEDIA_DELETE` به فیلتر نوع فعالیت در `/admin/logs`.
- `next.config.ts` — `experimental.serverActions.bodySizeLimit = "6mb"` برای عبور فایل تا ۵ مگابایت از Server Action (به‌همراه سرباره multipart).
- **رفع باگ مخزن:** الگوی `storage/` در `.gitignore` پوشه `src/lib/storage/` را هم نادیده می‌گرفت و فایل‌های آداپتور ذخیره‌سازی هرگز در Git ثبت نشده بودند؛ الگو به `/storage/` (فقط ریشه ذخیره‌سازی آپلود) محدود و `src/lib/storage/*` در همین checkpoint اضافه شد.
- Seed/پاک‌سازی E2E: `tests/e2e/global-setup.ts` ایندکس‌های `MediaAsset` را می‌سازد و رکورد/فایل‌های `e2e-` باقی‌مانده را پاک می‌کند.
- تست‌ها: `tests/unit/media.test.ts` (۷ تست: فرمت حجم، برش نام، ثابت‌ها و ابعاد PNG/JPEG/WebP) → مجموع ۱۱۴ تست / ۱۳ فایل؛ ۲ تست E2E جدید در describe «کتابخانه رسانه»: بارگذاری (رد فایل جعلی با Magic Bytes، بارگذاری PNG، پیش‌نمایش/نشانی، سرویس‌دهی `/api/media/...`، جست‌وجو/فیلتر، محافظ حذف با ارجاع حوزه آموزشی و آزادسازی پس از حذف حوزه، حذف تصویر → ۴۰۴، ثبت لاگ) و رد دسترسی مدیر بدون مجوز.

**راستی‌آزمایی 5e:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۳ فایل / ۱۱۴ تست) · `npm run build` ✅ · `npm run test:e2e` ✅ (**۴۵ تست**، ۱٫۲ دقیقه). checkpoint: `17498db7891396aefb81d1f4bf6da98375e0c4f5`.

**محدودیت‌ها:** بررسی کاربرد و حذف رسانه تراکنشی نیست (در فاصله بین بررسی و حذف نرم، ارجاع هم‌زمان ممکن است؛ DB تراکنش فعال ندارد)؛ حذف فایل پس از ثبت Audit به‌صورت best-effort است (اگر شکست بخورد رکورد حذف‌شده می‌ماند و فایل یتیم با کلید تصادفی باقی می‌ماند)؛ فقط ذخیره‌سازی محلی فعال است (آداپتور S3/ابر وجود ندارد)؛ تغییر اندازه/بهینه‌سازی/حذف EXIF و تولید نسخه‌های واکنش‌گرا انجام نمی‌شود؛ ابعاد فقط از هدر خوانده می‌شود و برای فرمت‌های ناشناخته `null` است؛ آپلود از طریق Server Action به سقف بدنه ۶ مگابایت نیاز دارد (در استقرارهای دارای محدودیت پلتفرم باید بررسی شود).

### Phase 5f — نمای سایت (Appearance) ✅ تکمیل و راستی‌آزمایی‌شده

- `src/lib/content/appearance.ts` — ثابت‌های `SITE_PALETTES` (`blueprint`/`teal`/`amber`)، `DEFAULT_SITE_NAME`، `PALETTE_META` (برچسب/توضیح/نمونه رنگ) و `SECTION_IMAGE_LABELS`؛ `isLibraryImageUrl` (فقط `/api/media/images/<uuid>.jpg|png|webp`) و `isSafePublicImageUrl` (کتابخانه/مسیر محلی/https).
- `src/lib/validations/appearance.ts` — `appearanceSchema`: نام سایت trim/۲ تا ۱۲۰ کاراکتر، رد `<` `>` `{}` و کاراکترهای کنترلی/جهت‌ی، enum پالت، شناسه رسانه خالی یا ObjectId، تصاویر بخش‌ها فقط URL کتابخانه رسانه. `zodFieldErrors` در `src/lib/validations/common.ts` برای مسیرهای تودرتو مثل `sectionImages.hero` به‌روزرسانی شد (سازگار با فیلدهای flat قبلی).
- `src/services/admin-appearance.service.ts` — `getAdminAppearance` (مقادیر فعلی + گزینه‌های کتابخانه رسانه تا ۲۰۰ مورد به‌علاوه تصاویر انتخاب‌شده قدیمی‌تر)؛ `src/services/public-settings.service.ts` — `getPublicSiteSettings` با `cache`، resolve امن شناسه‌های رسانه (فقط `deletedAt: null`) و fallback پیش‌فرض/demo.
- `src/lib/actions/appearance.actions.ts` — `updateAppearanceAction` با `assertAdmin` + `hasPermission(admin, "MANAGE_APPEARANCE")` (فقط SUPER_ADMIN)، اعتبارسنجی سرور، اطمینان از وجود و حذف‌نشدن تصاویر در `MediaAsset` (شناسه و URL)، `runAuditedWrite` با `SETTINGS_UPDATE`/entityType `SiteSettings` و before/after، ذخیره `updatedById`/`lastAuditId`/`appliedAuditIds` به‌صورت upsert روی `_id: "site"`، revalidate مسیرهای عمومی و پنل.
- پنل: `src/app/admin/(panel)/appearance/page.tsx` واقعی (`force-dynamic`) با `PermissionDenied`؛ `appearance-form.tsx` (فرم RHF + zod، انتخاب پالت با پیش‌نمایش زنده، نام سایت، انتخاب‌گر لوگو/هیرو/تصویر پیش‌فرض خبر/۴ تصویر بخش‌ها، نمایش خطاهای سرور)؛ `media-picker.tsx` (مودال جست‌وجو/انتخاب از کتابخانه با پیش‌نمایش و پاک‌کردن انتخاب، بدون ورود دستی URL)؛ حذف placeholder «نمای سایت» از `panel-nav.ts`؛ افزودن `SETTINGS_UPDATE` به فیلتر `/admin/logs` و `ACTION_TONE`.
- سایت عمومی: `(public)/layout.tsx` اکنون `force-dynamic`، `data-palette` روی پوسته + `bg-paper text-ink`، `generateMetadata` پویا (نام/OG/Twitter با حفظ تصویر پیش‌فرض)، ارسال `siteName`/`logoUrl` به هدر/فوتر/منوی موبایل؛ `Logo` نمایش لوگوی کتابخانه یا نشان پیش‌فرض و نام پویا. CSS پالت‌های `teal`/`amber` (روشن و تیره) در `globals.css` فقط با انتخابگر `[data-palette=...]` (بدون تزریق CSS). هیرو: تصویر اصلی جای طرح نمادین و تصویر اختیاری پس‌زمینه؛ بخش‌های اخبار/حوزه‌ها/خدمات تصویر شاخص اختیاری؛ تصویر پیش‌فرض خبر در صفحه اصلی، فهرست و جزئیات خبر و OG.
- Seed/آزمون‌ها: `tests/unit/appearance.test.ts` (۱۱ تست: schema، تودرتویی خطاها، ثابت‌ها، اعتبار URL) → مجموع ۱۲۵ تست / ۱۴ فایل؛ `tests/e2e/global-setup.ts` هر بار تنظیمات نمای سایت را به پیش‌فرض برمی‌گرداند؛ ۲ تست E2E جدید در describe «نمای سایت»: اعتبارسنجی، ذخیره نام/پالت/لوگو/۷ تصویر از کتابخانه، عدم اعمال پیش‌نمایش قبل از ذخیره، اثر عمومی (پالت CSS، نام، لوگو، تصاویر بخش‌ها، تصویر پیش‌فرض خبر)، محافظ حذف رسانه با ۷ کاربرد، لاگ `SETTINGS_UPDATE` + جزئیات، و رد مدیر بدون مجوز؛ پاک‌سازی تنظیمات/خبر/رسانه در `finally`.

**راستی‌آزمایی 5f:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۴ فایل / ۱۲۵ تست) · `npm run build` ✅ · `npm run test:e2e` ✅ (**۴۷ تست**، ۱٫۲ دقیقه). checkpoint: `bd0790c7547c110189f522a0bc5e263768175414`.

**محدودیت‌ها:** فقط مدیر ارشد (SUPER_ADMIN) به نمای سایت دسترسی دارد و `MANAGE_APPEARANCE` به ADMIN واگذار نمی‌شود؛ تصاویر بخش‌ها فقط از کتابخانه رسانه انتخاب می‌شوند و ورود دستی URL ممکن نیست؛ پالت‌ها فقط سه مقدار enum هستند (بدون رنگ سفارشی/CSS دلخواه)؛ در حالت demo تنظیمات نمای سایت ثابت/پیش‌فرض است؛ شناسه رکورد `SiteSettings` در ستون «شناسه رکورد» گزارش فعالیت‌ها تصادفی نمایش داده می‌شود (بازیابی PENDING با `_id: "site"` انجام می‌شود)؛ لوگوی سفارشی فقط در `Logo` عمومی اعمال می‌شود و تصویر OG ثابت `og-cover.png` است.

### Phase 5g — ویرایشگر متن غنی، پاک‌سازی HTML و صفحات عمومی اطلاعیه‌ها/رویدادها ✅ تکمیل و راستی‌آزمایی‌شده

- وابستگی‌ها: `@tiptap/react@3.35.3`، `@tiptap/starter-kit@3.35.3`، `@tiptap/pm@3.35.3` و `isomorphic-dompurify@4.10.0` (نصب دقیق با نسخه ثابت در `package.json`/`package-lock.json`).
- `src/lib/content/rich-text.ts` — فهرست مجاز سخت‌گیرانه تگ/ویژگی، `sanitizeRichHtml` با DOMPurify (هوک برای `target="_blank"` و `rel="noopener noreferrer nofollow"` روی پیوندهای خارجی و حذف `target/rel` بدون `href`)، `richTextToPlainText`، `prepareStoredContent(format, content)` (پاک‌سازی HTML + استخراج `contentText` در سمت سرور)، `contentTextLength` و `contentToEditorHtml` (تبدیل محتوای ساده قدیمی به HTML ویرایشگر و پاک‌سازی مجدد قالب html). `src/lib/content/link.ts` — `normalizeLinkHref` فقط http/https/mailto/tel، مسیر داخلی یا لنگر؛ بدون `//`، فاصله یا اسکیم خطرناک.
- `src/lib/validations/content-format.ts` + به‌روزرسانی `news.ts`/`content.ts` — فیلد اختیاری `contentFormat` (`plain`/`html`؛ پیش‌فرض `plain` برای داده قدیمی) و اعتبارسنجی حداقل ۵۰ کاراکتر بر اساس متن قابل‌نمایش (`contentTextLength`).
- اکشن‌ها/سرویس‌ها: `news.actions.ts` و `content.actions.ts` محتوای html را پیش از ذخیره با `prepareStoredContent` پاک‌سازی و `content`/`contentText`/`contentFormat` را ذخیره می‌کنند؛ snapshotهای Audit شامل `contentFormat` است؛ سرویس‌های پنل `contentFormat` را برمی‌گردانند.
- ویرایشگر: `src/components/admin/rich-text-editor.tsx` — Tiptap با `immediatelyRender: false` (سازگار با SSR)، StarterKit با زیرعنوان ۲/۳، فهرست/نقل‌قول/پیوند/پررنگ/مورب/زیرخط/خط‌خورده/واگرد/ازنو، نوار پیوند درون‌خطی با اعتبارسنجی `normalizeLinkHref`، `role="textbox"` و `aria-label/aria-invalid/aria-describedby`، همگام‌سازی کنترل‌شده با `setContent(..., { emitUpdate: false })`. فرم‌های خبر/اطلاعیه/رویداد از `Controller` + ورودی مخفی `contentFormat="html"` استفاده می‌کنند؛ صفحات ویرایش محتوای ساده قدیمی را با `contentToEditorHtml` به ویرایشگر می‌دهند. CSS ویرایشگر و `.rich-content` در `globals.css`.
- نمایش عمومی: `NewsContent` برای `contentFormat === "html"` محتوا را دوباره در سرور پاک‌سازی و با `.rich-content` رندر می‌کند (دفاع در عمق)؛ قالب `plain` قبلی بدون تغییر (شامل `parseContent`) رندر می‌شود. صفحه جزئیات خبر `contentFormat` را پاس می‌دهد.
- صفحات عمومی جدید: `/announcements` و `/announcements/[slug]`، `/events` و `/events/[slug]` با `force-dynamic`، metadata/OG، breadcrumb، کارت‌ها، جست‌وجو، صفحه‌بندی، EmptyState و skeleton بارگذاری (فهرست‌ها در گروه `(list)` تا `notFound()` صفحات جزئیات واقعاً ۴۰۴ برگرداند). فیلتر عمومی `status: PUBLISHED, deletedAt: null, publishedAt <= now` و برای اطلاعیه `expiresAt == null` یا `> now` در `src/lib/content/public-visibility.ts`. سرویس‌های `public-announcements.service.ts` و `public-events.service.ts` در حالت demo بدون اتصال DB خروجی خالی برمی‌گردانند.
- ناوبری/نقشه سایت: افزودن «اطلاعیه‌ها» و «رویدادها» به `NAV_LINKS` (فوتر خودکار) و ورودی‌های آن‌ها در `sitemap.ts` فقط برای محتوای عمومی مجاز؛ عنوان «حوزه‌ها»/«سامانه‌ها» برای جا شدن در نوار دسکتاپ کوتاه شد و لینک «اخبار و اطلاعیه‌ها» → `/news` حفظ شد. `ANNOUNCEMENT_PRIORITY_META` به `src/lib/content/announcements.ts` منتقل و از `admin/content-status.ts` بازصادر شد.
- تست‌ها: `tests/unit/rich-text.test.ts` (۲۵ تست: sanitize/XSS، پیوند امن، متن ساده، `prepareStoredContent`، `normalizeLinkHref`، اعتبارسنجی `contentFormat` و visibility) → مجموع ۱۵۰ تست / ۱۵ فایل. `tests/e2e/rich-content.spec.ts` (۲ تست: ویرایشگر غنی با نوار ابزار + پیوند نامعتبر/معتبر، بررسی سند ذخیره‌شده، نمایش عمومی، دفاع در عمق XSS با HTML آلوده مستقیم در DB؛ صفحات عمومی اطلاعیه/رویداد شامل انقضا، پیش‌نویس، جست‌وجو و ۴۰۴)؛ سناریوهای قدیمی `#content` در `admin.spec.ts` با `fillRichContent` یا پاراگراف ساده سازگار شدند.

**راستی‌آزمایی 5g:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۵ فایل / ۱۵۰ تست) · `npm run build` ✅ · `npm run test:e2e` ✅ (**۴۹ تست**، ۱٫۳ دقیقه). checkpoint: `fbf074197bf92aa4f461e7fafd65dbe53b56a7ac`.

**محدودیت‌ها:** ویرایشگر فقط زیرمجموعه‌ای از قالب‌بندی (بدون تصویر/جدول/ویدئو/رنگ دلخواه) دارد و تصویر جداگانه از کتابخانه رسانه انتخاب می‌شود؛ HTML ذخیره‌شده در هر حال در سرور با فهرست مجاز پاک می‌شود و اسکیم‌های خطرناک پیوند پذیرفته نمی‌شوند؛ در حالت demo فهرست اطلاعیه‌ها/رویدادها خالی است (fixtureهای demo در Phase 6)؛ جست‌وجوی عمومی روی `contentText` با regex ساده (بدون ایندکس متنی) انجام می‌شود؛ محتوای ساده قدیمی در اولین ویرایش به `html` تبدیل و ذخیره می‌شود (نمایش یکسان می‌ماند)؛ متن‌های ذخیره‌شده پیش از 5g با `contentFormat: "plain"` بدون تغییر نمایش داده می‌شوند؛ ویرایشگر غنی هنوز در آزمون‌های اختصاصی کیبورد/دسترس‌پذیری (axe) بررسی نشده است.

### باقی‌مانده فاز ۵

- موردی باقی نمانده است؛ 5a تا 5g (از جمله صفحات عمومی اطلاعیه‌ها/رویدادها و اعمال `expiresAt`) تکمیل و commit شده‌اند. فاز ۶ در ادامه می‌آید.

## فاز ۶ — حالت demo read-only + سازگاری Vercel ✅ تکمیل و راستی‌آزمایی‌شده

**انجام‌شده:**
- `src/lib/demo/guard.ts` — `DEMO_READ_ONLY_CODE = "DEMO_READ_ONLY"`، `DEMO_READ_ONLY_MESSAGE`، `DemoReadOnlyError`، `assertNotDemoMode()` و `demoReadOnlyResult()`؛ `ActionResult` در `src/lib/validations/common.ts` فیلد اختیاری `code?: string` گرفت (سازگار با عقب).
- `src/lib/demo/fixtures.ts` — داده‌های نمونه قطعی و مستقل از MongoDB: ۴ دسته خبر، ۶ خبر (۵ منتشرشده شامل ۱ ویژه + ۱ پیش‌نویس)، ۴ اطلاعیه (۳ عمومی شامل ۱ سنجاق‌شده/فوری و ۱ منقضی‌شده در ۲۰۲۴)، ۴ رویداد (۳ عمومی + ۱ پیش‌نویس)، ۶ لاگ Audit و هویت `DEMO_ADMIN` (نقش ADMIN، بدون رمز و بدون مجوز). توابع `getDemoPublicNews/Announcements/Events` (فیلتر انتشار/حذف‌نشده/انقضا و مرتب‌سازی) و `demoMatchesQuery` (نرمال‌سازی فارسی/عربی، case-insensitive). تصاویر نمونه از SVGهای موجود `public/images/news-*.svg`.
- سرویس‌های عمومی/داشبورد: شاخه‌های demo در `news.service.ts` (ویژه/خانه/فهرست با q+category+صفحه‌بندی/دسته‌ها با شمارش/جزئیات/مرتبط)، `public-announcements.service.ts` و `public-events.service.ts` (فهرست/جست‌وجو/صفحه‌بندی/جزئیات)، `admin-news.service.ts` (`getDashboardStats` با آمار نمونه: total 6، published 5، drafts 1، featured 1، recentActivityCount 6) و `sitemap.ts` (ورودی‌های ثابت + خبر/اطلاعیه/رویداد نمونه، بدون پیش‌نویس/منقضی). `public-content.service.ts` و `public-settings.service.ts` از قبل در demo خروجی ثابت/پیش‌فرض می‌دادند.
- پنل فقط‌خواندنی: `getAdmin()` در demo بلافاصله هویت `DEMO_ADMIN` را بدون `auth()`/`connectDB()` برمی‌گرداند؛ `proxy.ts` در demo همه `/admin/*` را بدون کوکی عبور می‌دهد؛ `authorize()` در `src/lib/auth/index.ts` در demo فوراً `null` برمی‌گرداند (بدون DB/rate-limit). `AdminShell` پراپ `readOnly` گرفت: بنر `data-testid="demo-readonly-banner"`، بج «فقط‌خواندنی (Demo)»، حذف زنگ اعلان/منوی حساب/فرم خروج و فوتر ثابت. داشبورد آمار نمونه و میانبرهای عمومی نشان می‌دهد و دکمه «خبر جدید»/میانبر ایجاد را حذف می‌کند. همه صفحات غیر داشبورد پنل پیش از هر فراخوانی سرویس با `isDemoMode()` کامپوننت مشترک `DemoUnavailable` (`data-testid="demo-unavailable"`) را برمی‌گردانند (به‌جز `/admin/settings` که همان `ComingSoon` بدون DB است). `/admin/login` در demo صفحه اطلاع‌رسانی `demo-login-notice` بدون فرم ورود است.
- مسدودسازی سمت سرور همه mutationها: ۲۸ اکشن نوشتنی/احراز هویت در ۹ فایل `src/lib/actions/*.actions.ts` پیش از هر تماس با Auth/DB/FS/FormData مسدود می‌شوند؛ ۲۷ اکشن (شامل `loginAction`) پاسخ یکنواخت `{ ok: false, code: "DEMO_READ_ONLY", message: ... }` می‌دهند و `DemoReadOnlyError` در catchها هم به همان پاسخ نگاشت می‌شود؛ `logoutAction` به `/admin/login` هدایت می‌شود؛ `getUnreadNotificationCountAction` (فقط‌خواندنی) بدون DB مقدار `{ count: 0 }` برمی‌گرداند. دفاع در عمق: `/api/media/[...key]` در demo همیشه ۴۰۴ بدون خواندن storage؛ `LocalStorageAdapter.save/delete` با `assertNotDemoMode()` رد می‌شوند؛ `beginPendingAudit`/`writeStandaloneAudit` در `src/lib/audit/engine.ts` پیش از `connectDB()` محافظت دارند؛ `connectDB` از قبل در demo خطای `DemoModeDatabaseError` می‌دهد.
- تست‌ها: `tests/unit/demo.test.ts` (۱۵ تست: قطعی/یکتایی fixtureها، فیلتر عمومی/انقضا/پیش‌نویس، جست‌وجوی فارسی/عربی، سرویس‌های عمومی/داشبورد/نقشه سایت، محافظ guard، رد DB/Audit/Storage بدون نوشتن فایل) و `tests/unit/demo-actions.test.ts` (۵ تست: رد یکنواخت همه ۲۸ اکشن با mock کردن Auth/DB تا هر تماس غیرمجاز خطا دهد؛ ورود/خروج؛ شمارش اعلان). `playwright.demo.config.ts` + `scripts/run-demo-e2e.mjs` + `npm run test:e2e:demo` (بیلد و اجرا با `APP_MODE=demo` و بدون `MONGODB_URI` روی پورت ۳۲۰۰) و `tests/e2e-demo/demo.spec.ts` (۱۳ تست): صفحات عمومی نمونه/جست‌وجو/۴۰۴ پیش‌نویس و منقضی/نقشه سایت، صفحه ورود بدون فرم، داشبورد بدون کوکی با آمار نمونه و بدون کنترل نوشتنی، ۲۳ مسیر غیر داشبورد با `demo-unavailable` و بدون فرم/فایل ورودی، `/admin/settings`، عدم ایجاد نشست با POST مستقیم Auth.js، ۴۰۴ رسانه محلی و عدم افشای `mongodb://`/`MONGODB_URI`/`AUTH_SECRET`/هش argon2 در HTML.
- سازگاری Vercel: بیلد demo فقط با `APP_MODE=demo` و بدون `MONGODB_URI` موفق است؛ صفحات عمومی/پنل/نقشه سایت پویا یا ثابت بدون DB هستند و هیچ اتصالی در زمان build/start برقرار نمی‌شود.

**راستی‌آزمایی Phase 6:** typecheck ✅ · lint ✅ · `npm test` ✅ (۱۷ فایل / ۱۷۰ تست) · بیلد demo بدون `MONGODB_URI` (`APP_MODE=demo`) ✅ · `npm run test:e2e:demo` ✅ (۱۳ تست، ۱۰٫۸ ثانیه) · `npm run build` محلی ✅ · `npm run test:e2e` ✅ (۴۹ تست، ۱٫۳ دقیقه). checkpoint کد: `8740b3f93defff4a20f491d834c03c4048e4b34c`.

**محدودیت‌ها:** فقط‌خواندنی بودن demo در سطح برنامه اعمال می‌شود؛ مسیر Auth.js برای اجرا به `AUTH_SECRET` نیاز دارد (صفحات سایت/پنل demo به آن وابسته نیستند و در E2E بدون MONGODB_URI کار کردند)؛ تاریخ‌های fixture ثابت‌اند و پس از ۲۰۳۰‑۱۲‑۳۱ اطلاعیه کارگاه به‌صورت خودکار منقضی می‌شود؛ `/admin/settings` در demo همان صفحه «به‌زودی» را نشان می‌دهد نه `DemoUnavailable`؛ آزمون E2E demo فقط پروژه دسکتاپ دارد و آزمون اختصاصی a11y ندارد؛ در demo کتابخانه رسانه/کاربران/اعلان‌ها/گزارش‌ها فقط پیام «فقط‌خواندنی» می‌دهند و داده واقعی ندارند؛ تصاویر نمونه از SVGهای `public/images` هستند.

## فاز ۷ — QA نهایی و تحویل ✅ تکمیل و راستی‌آزمایی‌شده

**انجام‌شده:**
- **ممیزی و مستندسازی امنیت:** `docs/security.md` — کنترل‌های پیاده‌سازی‌شده (Argon2id، محدودسازی نرخ شناسه/IP، `tokenVersion`، مجوزها، zod، پاک‌سازی DOMPurify و پیوندهای امن، `escapeRegExp` در جست‌وجو، ذخیره‌سازی رسانه با Magic Bytes/Path Traversal، دفاع در عمق demo، سربرگ‌های امنیتی/noindex/`no-store`) + مستندسازی صادقانه immutability: `AuditLog` فقط در سطح برنامه (pre-hookهای Mongoose) append-only است و MongoDB هیچ نقش/مجوزی برای جلوگیری از `update/delete` مستقیم (`mongosh`/درایور خام/`Model.collection.*`) ایجاد نمی‌کند؛ هیچ جداسازی کاربر DB برای commit/recovery وجود ندارد؛ `recoverPendingAudits` پیاده و تست شده اما زمان‌بند/اجرای خودکار ندارد و صفحه گزارش فقط `COMMITTED` را نشان می‌دهد. محدودیت‌های مستندشده دیگر: نبود CSP سراسری و HSTS در برنامه (CSP فقط روی `/api/media/*`؛ HSTS باید در پراکسی/Vercel تنظیم شود)، اعتماد `getClientIp` به اولین `X-Forwarded-For` (نیازمند بازنویسی در پراکسی معتمد).
- **ممیزی QA:** `npm audit --omit=dev` → ۰ آسیب‌پذیری؛ ۶ تست جدید در `tests/e2e/qa.spec.ts` (سربرگ‌های امنیتی + `no-store` + حذف `X-Powered-By`؛ canonical/OG/`noindex`؛ لینک پرش با کیبورد در سایت و پنل؛ ممیزی سبک a11y شامل alt تصاویر، نام دسترس‌پذیر لینک/دکمه‌ها، برچسب کنترل‌های فرم، id یکتا و یک `h1` در ۶ صفحه عمومی/ورود و ۵ صفحه پنل؛ `prefers-reduced-motion`) و ۲ تست QA در `tests/e2e-demo/demo.spec.ts` (canonical/OG/alt/لینک پرش و `<main>` پنل demo).
- **اصلاحات کد Phase 7:** `AdminShell` — افزودن لینک پرش «رفتن به محتوای اصلی»، `<main id="admin-main">` (قبلاً پنل landmark اصلی نداشت)، مدیریت فوکوس/تله Tab/بازگردانی فوکوس/قفل اسکرول کشوی موبایل؛ `(home)/page.tsx` canonical صفحه اصلی؛ `og:url` در metadata جزئیات خبر/اطلاعیه/رویداد؛ `robots: { index: false }` برای metadata «پیدا نشد» حوزه؛ `width/height` در `NewsImage`.
- **README و استقرار:** بازنویسی کامل `README.md` (امکانات، حالت‌ها، متغیرهای محیطی، اسکریپت‌ها، آزمون‌ها، معماری، استقرار، محدودیت‌های صادقانه)؛ `docs/deployment.md` (استقرار Vercel در حالت demo با جدول env و چک‌لیست؛ استقرار VPS/local با Nginx/systemd، build-time بودن `NEXT_PUBLIC_SITE_URL`، پشتیبان‌گیری/بازیابی MongoDB + `storage/uploads`، به‌روزرسانی و عیب‌یابی؛ تصریح عدم پشتیبانی local روی Vercel).
- **مستندات به‌روزشده:** `README.md`، `docs/deployment.md` (جدید)، `docs/security.md` (جدید)، `docs/project-architecture.md`، `docs/backup-model-handoff.md` و همین سند.

**راستی‌آزمایی Phase 7 (۲۰۲۶‑۱۲‑۲۶):** `npm run typecheck` ✅ · `npm run lint` ✅ · `npm test` ✅ (۱۷ فایل / ۱۷۰ تست) · `npm run build` محلی ✅ · `npm run test:e2e` ✅ (۵۵ تست، ۱٫۳ دقیقه) · `npm run test:e2e:demo` ✅ (بیلد demo بدون `MONGODB_URI` + ۱۵ تست، ۱۱٫۴ ثانیه) · build نهایی محلی ✅ · `npm audit --omit=dev` ✅ (۰ آسیب‌پذیری). checkpoint کد: `1e37b13a3219b0d8a449b58498b3a7f59f1eef2c`.

**محدودیت‌ها:** ممیزی a11y سبک و بدون axe-core/screen reader است؛ ممیزی امنیتی یک penetration test مستقل نیست؛ CSP سراسری و HSTS در برنامه تنظیم نشده‌اند؛ `AuditLog` فقط application-level است و recovery خودکار ندارد؛ `getClientIp` به هدر پراکسی معتمد وابسته است؛ `npm audit` فقط وابستگی‌های production را بررسی کرد (dev جداگانه ثبت نشد)؛ `NEXT_PUBLIC_SITE_URL` در زمان build درج می‌شود؛ محدودیت‌های فازهای قبل (نبود حذف واقعی کاربر، ۲۰۰ بودن `notFound()` در صفحات `(panel)`، نبود اعلان حساب/ایمیل و بازیابی رمز، جست‌وجوی regex ساده، نبود آزمون اختصاصی axe برای ویرایشگر، محدودیت‌های demo) به قوت خود باقی‌اند.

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
| ۲۰۲۶‑۱۲‑۲۵ | checkpoint Phase 4b → commit `33bd4eb` | ✅ |
| ۲۰۲۶‑۱۲‑۲۵ | Phase 5a: پنل گردش کاری خبر + یادداشت اجباری بررسی + تست E2E؛ typecheck/lint/۸۵ unit/build/۳۸ E2E | ✅ |
| ۲۰۲۶‑۱۲‑۲۵ | Phase 5b: اعلان‌ها (سرویس/اکشن/صفحه/زنگ polling) + emit از گردش خبر + تست E2E؛ typecheck/lint/۸۵ unit/build/۳۸ E2E | ✅ |
| ۲۰۲۶‑۱۲‑۲۵ | Phase 5c: CRUD اطلاعیه‌ها/رویدادها + گردش کاری و اعلان مشترک + تست‌ها؛ typecheck/lint/۹۷ unit/build/۴۰ E2E | ✅ |
| ۲۰۲۶‑۱۲‑۲۵ | Phase 5d: CRUD حوزه‌های آموزشی/لینک‌های سریع + تجمیع DB در سایت عمومی + Seed + تست‌ها؛ typecheck/lint/۱۰۷ unit/build/۴۳ E2E | ✅ |
| ۲۰۲۶‑۱۲‑۲۵ | Phase 5e: کتابخانه رسانه (بارگذاری/فهرست/پیش‌نمایش/محافظ حذف/Audit) + رفع ignore پوشه storage + تست‌ها؛ typecheck/lint/۱۱۴ unit/build/۴۵ E2E | ✅ |
| ۲۰۲۶‑۱۲‑۲۵ | Phase 5f: نمای سایت (نام/پالت/لوگو/تصاویر بخش‌ها از کتابخانه با انتخاب‌گر، Audit `SETTINGS_UPDATE`، اعمال عمومی، تست‌ها)؛ typecheck/lint/۱۲۵ unit/build/۴۷ E2E | ✅ |
| ۲۰۲۶‑۱۲‑۲۵ | Phase 5g: ویرایشگر Tiptap + DOMPurify + `contentFormat` + صفحات عمومی اطلاعیه‌ها/رویدادها با `expiresAt`؛ typecheck/lint/۱۵۰ unit/build/۴۹ E2E | ✅ |
| ۲۰۲۶‑۱۲‑۲۶ | Phase 6: fixtures ثابت demo + سرویس‌ها/نقشه سایت + پنل فقط‌خواندنی + مسدودسازی ۲۸ اکشن/Storage/Audit/Media + ۲۰ unit و ۱۳ E2E demo | ✅ |
| ۲۰۲۶‑۱۲‑۲۶ | typecheck + lint + `npm test` (۱۷۰) + بیلد demo بدون `MONGODB_URI` + `test:e2e:demo` (۱۳) + build محلی + `test:e2e` (۴۹) پس از Phase 6 | ✅ همه سبز |
| ۲۰۲۶‑۱۲‑۲۶ | checkpoint کد Phase 6 → commit `8740b3f` | ✅ |
| ۲۰۲۶‑۱۲‑۲۶ | Phase 7: اصلاحات a11y/SEO پنل و سایت + ۶ تست QA محلی + ۲ تست QA demo + README/`deployment.md`/`security.md` | ✅ |
| ۲۰۲۶‑۱۲‑۲۶ | typecheck + lint + `npm test` (۱۷۰) + build محلی + `test:e2e` (۵۵، ۱٫۳ دقیقه) + `test:e2e:demo` (۱۵، ۱۱٫۴ ثانیه؛ بیلد demo بدون `MONGODB_URI`) + build نهایی محلی + `npm audit --omit=dev` (۰) | ✅ همه سبز |
| ۲۰۲۶‑۱۲‑۲۶ | checkpoint کد Phase 7 → commit `1e37b13` | ✅ |