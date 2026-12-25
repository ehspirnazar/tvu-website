# امنیت، ممیزی QA و immutability — وب‌سایت دانشگاه ملی مهارت (نسخه ۲)

این سند وضعیت واقعی امنیت و نتایج ممیزی Phase 7 (تاریخ ۲۰۲۶‑۱۲‑۲۶) را صادقانه مستند می‌کند؛ نه ادعای بیش از آنچه پیاده شده است.

## ۱. خلاصه اجرایی

- احراز هویت با Auth.js 5 (نشست JWT، پیش‌فرض HttpOnly/SameSite=Lax و Secure در production)، رمز با **Argon2id**، محدودسازی تلاش ورود بر اساس شناسه و IP، نسخه توکن (`tokenVersion`) برای ابطال نشست‌ها و الزام تغییر رمز اولیه.
- مجوزها سمت سرور در layout پنل و تک‌تک Server Actionها اعمال می‌شوند؛ `src/proxy.ts` فقط بررسی سریع وجود کوکی برای هدایت است و مرز امنیتی نیست.
- همه ورودی‌های Server Actionها با zod سمت سرور اعتبارسنجی می‌شوند؛ جست‌وجوی عمومی از `escapeRegExp` استفاده می‌کند؛ محتوای غنی با DOMPurify و فهرست مجاز تگ/ویژگی در سرور پاک‌سازی می‌شود و پیوندهای خارجی `rel="noopener noreferrer nofollow"` می‌گیرند.
- ذخیره‌سازی رسانه محلی با Magic Bytes (JPEG/PNG/WebP)، سقف ۵ مگابایت، نام UUID، جلوگیری از Path Traversal و سرو با `nosniff`/CSP سندباکس انجام می‌شود.
- حالت `demo` بدون DB/FS نوشتنی است؛ همه اکشن‌ها پیش از هر تماس با Auth/DB/FS مسدود و در چند لایه دفاعی دیگر (Media route، LocalStorageAdapter، Audit engine، `connectDB`) نیز رد می‌شوند.
- **مهم‌ترین محدودیت مستندشده:** `AuditLog` فقط در سطح برنامه (Mongoose) append-only است، نه در سطح دیتابیس. جزئیات در بخش ۳.

## ۲. کنترل‌های پیاده‌سازی‌شده

### احراز هویت و نشست

- `loginAction`/Auth.js: بررسی ورودی با `loginSchema`، قفل موقت پس از ۵ تلاش ناموفق برای هر شناسه در ۱۵ دقیقه و ۲۰ تلاش برای هر IP در ۱۵ دقیقه (`LOGIN_LIMITS`)، مصرف زمان ثابت برای شناسه ناموجود (`burnVerify`)، ثبت `AuditLog` برای ورود موفق.
- نشست JWT با `maxAge` ۸ ساعت؛ `getAdmin()` در هر درخواست کاربر را از DB می‌خواند و `isActive` و تطابق `tokenVersion` را بررسی می‌کند. تغییر رمز `tokenVersion` را افزایش می‌دهد و همه نشست‌های قبلی را باطل می‌کند.
- کاربر `mustChangePassword` تا تغییر رمز به مسیرهای دیگر پنل دسترسی ندارد (ریدایرکت در layout و خطای `PASSWORD_CHANGE_REQUIRED` در اکشن‌ها).
- `SUPER_ADMIN` یگانه با ایندکس یکتای جزئی `uniq_super_admin`؛ غیرفعال/حذف آن مسدود است. `ADMIN` فقط مجوزهای اعطایی از `ASSIGNABLE_PERMISSIONS` را دارد و `MANAGE_APPEARANCE` فقط برای `SUPER_ADMIN` است. `EDITOR` متن دیگران را تغییر نمی‌دهد و `AUTHOR` فقط محتوای خودش را مدیریت می‌کند و انتشار مستقیم ندارد.
- `demo`: `authorize()` فوراً `null` برمی‌گرداند (بدون DB/rate-limit)، `getAdmin()` هویت مصنوعی `DEMO_ADMIN` بدون رمز/مجوز می‌دهد و هرگونه نوشتن در لایه اکشن/سرویس مسدود است.

### ورودی، خروجی و XSS

- همه اکشن‌ها ورودی `unknown` را با schemaهای zod (`src/lib/validations/`) سمت سرور parse می‌کنند؛ خطاها به‌صورت `fieldErrors` امن برگردانده می‌شوند.
- `src/lib/content/rich-text.ts`: فهرست مجاز سخت‌گیرانه تگ‌ها (بدون script/iframe/style/رویدادهای inline)، حذف `target/rel` بدون `href`، اجبار `target="_blank"` + `rel="noopener noreferrer nofollow"` روی پیوند خارجی و `javascript:`/اسکیم‌های خطرناک رد می‌شوند. HTML ذخیره‌شده هنگام نمایش عمومی دوباره در سرور پاک‌سازی می‌شود (دفاع در عمق؛ تست E2E با HTML آلوده مستقیم در DB).
- جست‌وجو: `q` حداکثر ۱۰۰ کاراکتر، نرمال‌سازی فارسی/عربی و `escapeRegExp` پیش از ساخت `RegExp`؛ کوئری‌ها با Mongoose و مقداردهی پارامتری اجرا می‌شوند.
- خروجی React به‌صورت پیش‌فرض escape می‌شود؛ از `dangerouslySetInnerHTML` فقط برای HTML پاک‌سازی‌شده استفاده می‌شود.
- فیلدهای حساس (`passwordHash`، توکن، نشست، کوکی، authorization، credential و ...) پیش از ذخیره در `beforeData/afterData` لاگ حذف می‌شوند (`sanitizeForAudit`) و خطاهای لاگ کوتاه و امن ذخیره می‌شوند (`safeAuditError`).

### رسانه و فایل

- مسیر ذخیره‌سازی `storage/uploads` بیرون از `public` و Git-ignored است؛ نام فایل UUID تولید سرور است؛ نوع فایل از روی Magic Bytes تشخیص داده می‌شود نه پسوند/هدر کلاینت؛ سقف ۵ مگابایت؛ کلید ذخیره‌سازی با regex و بررسی `path.relative` محافظت می‌شود.
- `/api/media/[...key]`: فقط کلید معتبر دو بخشی `images/<uuid>.<ext>`؛ پاسخ با `X-Content-Type-Options: nosniff`، `Content-Disposition: inline`، `Content-Security-Policy: default-src 'none'; sandbox`، `Cross-Origin-Resource-Policy: same-origin` و Cache-Control یک‌ساله؛ در `demo` همیشه ۴۰۴ بدون خواندن فایل.
- محافظ حذف رسانه استفاده در محتوا/تنظیمات را بررسی می‌کند، اما این بررسی با ایجاد ارجاع هم‌زمان تراکنشی نیست؛ حذف فیزیکی فایل پس از Audit به‌صورت best-effort انجام می‌شود.

### حالت demo

- `src/lib/demo/guard.ts`: `DEMO_READ_ONLY_CODE`/`DEMO_READ_ONLY_MESSAGE`/`DemoReadOnlyError`/`assertNotDemoMode()`/`demoReadOnlyResult()`.
- ۲۷ اکشن نوشتنی/ورود پاسخ یکنواخت `{ ok:false, code:"DEMO_READ_ONLY", message }` می‌دهند، `logoutAction` به `/admin/login` هدایت می‌شود و شمارش اعلان بدون DB `{ count: 0 }` برمی‌گرداند. این بررسی پیش از parse ورودی، FormData، Auth یا DB انجام می‌شود.
- دفاع در عمق: `connectDB()` در demo خطای `DemoModeDatabaseError` می‌دهد؛ `LocalStorageAdapter.save/delete` و `beginPendingAudit`/`writeStandaloneAudit` با `assertNotDemoMode()` رد می‌شوند؛ `/api/media/*` همیشه ۴۰۴ است.
- تست‌های امنیتی: `tests/unit/demo-actions.test.ts` ماژول‌های Auth/DB را mock می‌کند تا هر تماس ناخواسته خطا دهد؛ `tests/e2e-demo/demo.spec.ts` عدم ایجاد نشست با POST مستقیم به `/api/auth/callback/credentials`، ۴۰۴ رسانه/Path Traversal و عدم افشای `mongodb://`، `MONGODB_URI`، `AUTH_SECRET`، `$argon2` و `passwordHash` در HTML را بررسی می‌کند.

### سربرگ‌ها و SEO

- `next.config.ts`: `X-Content-Type-Options: nosniff`، `X-Frame-Options: DENY`، `Referrer-Policy: strict-origin-when-cross-origin`، `Permissions-Policy: camera=(), microphone=(), geolocation=()`، `Cross-Origin-Opener-Policy: same-origin`؛ `poweredByHeader: false`؛ `Cache-Control: no-store` برای `/admin/:path*`.
- پنل با `metadata.robots` برابر `noindex, nofollow` و `robots.txt` مسیرهای `/admin` و `/api` را disallow می‌کند.
- **CSP سراسری و HSTS در خود برنامه تنظیم نشده‌اند** (CSP فقط روی پاسخ `/api/media/*` است). HSTS را باید در پراکسی معکوس/Vercel تنظیم کرد؛ افزودن CSP سراسری به دلیل نیاز به بررسی دقیق اسکریپت‌های inline خود Next.js در این فاز انجام نشد.

## ۳. immutability در `AuditLog`: برنامه در برابر دیتابیس

### آنچه در سطح برنامه تضمین می‌شود (تست‌شده)

`src/models/AuditLog.ts` با pre-hookهای Mongoose این عملیات را از مسیر مدل مسدود می‌کند (`AuditLogImmutableError`):

| عملیات مدل | وضعیت |
| --- | --- |
| `save()` روی سند موجود | ❌ مسدود (فقط درج سند جدید مجاز است) |
| `deleteOne` / `deleteMany` / `findOneAndDelete` | ❌ مسدود |
| `replaceOne` / `findOneAndReplace` | ❌ مسدود |
| `updateMany` | ❌ مسدود |
| `updateOne` / `findOneAndUpdate` | فقط فیلدهای `status`، `committedAt`، `recoveredAt`، `lastError`، `attempts`، `updatedAt` (و فقط `$inc` روی `attempts`)؛ هر فیلد دیگر یا اپراتور دیگر مسدود |

ایندکس یکتای `auditId_unique` از تکرار شناسه تراکنش جلوگیری می‌کند. تست‌ها: `tests/integration/audit-recovery.test.ts` و بخش‌هایی از `tests/e2e/admin.spec.ts`.

### آنچه در سطح دیتابیس تضمین **نمی‌شود** (محدودیت صادقانه)

- MongoDB در این پروژه هیچ کاربر/نقش اختصاصی یا مجوز سطح collection برای `auditlogs` ایجاد نمی‌کند. هر کس با دسترسی مستقیم به دیتابیس (درایور خام MongoDB، `mongosh`، `mongodump/mongorestore`، مدیر سرور یا `Model.collection.*` که Middlewareهای Mongoose را دور می‌زند) می‌تواند سند `AuditLog` را تغییر دهد یا حذف کند.
- immutability فقط «application-level» است و در برابر مدیر سیستم/دسترسی مستقیم DB تضمین امنیتی/قضایی ندارد.
- MongoDB standalone تراکنش ندارد؛ بنابراین `runAuditedWrite` (ثبت PENDING → اعمال تغییر + `lastAuditId`/`appliedAuditIds` → COMMITTED) اتمیک نیست. اگر برنامه بین مراحل قطع شود، رکورد `PENDING` باقی می‌ماند.
- `recoverPendingAudits` وضعیت `PENDING` را بر اساس `auditId` ثبت‌شده در سند تغییر‌یافته تعیین می‌کند (`COMMITTED` یا `FAILED`) و تست شده است، اما **هیچ زمان‌بند/CLI/مسیر خودکاری آن را اجرا نمی‌کند**؛ باید در عملیات بازیابی به‌صورت دستی فراخوانی شود. صفحه «گزارش فعالیت‌ها» فقط لاگ‌های `COMMITTED` را نمایش می‌دهد.
- پیشنهادهای سخت‌سازی (پیاده‌سازی‌نشده): محدودکردن دسترسی شبکه‌ای/سیستمی به MongoDB، جداسازی اتصال commit/recovery لاگ از اتصال نوشتن معمولی با کاربر محدود (`insert`/`find` روی `auditlogs`)، ارسال دوره‌ای لاگ‌ها به ذخیره‌گاه فقط‌افزودنی بیرونی (WORM/SIEM) و استفاده از نقش‌های مدیریتی محدود. MongoDB مجوز سطح فیلد ندارد و ممنوع‌کردن کامل `update` روی `auditlogs` برای کاربر برنامه، مرحله commit/recovery را می‌شکند؛ بنابراین نیازمند طراحی جداگانه است.

## ۴. ممیزی Phase 7 و تغییرات اعمال‌شده

روش: بازبینی کد مسیرهای حساس، اجرای `npm audit --omit=dev`، افزودن ۶ تست QA در `tests/e2e/qa.spec.ts` و ۲ تست QA در `tests/e2e-demo/demo.spec.ts`، اجرای کامل unit/build/E2E محلی و demo.

- **وابستگی‌ها:** `npm audit --omit=dev` → ۰ آسیب‌پذیری (total/high/critical/moderate/low همه ۰). `npm audit` کامل dev را در بر نمی‌گیرد؛ خروجی dev جداگانه در این فاز ثبت نشده است.
- **رفع‌شده در این فاز:**
  - `AdminShell`: افزودن لینک پرش «رفتن به محتوای اصلی»، عنصر `<main id="admin-main">` (قبلاً پنل landmark اصلی نداشت)، مدیریت فوکوس/تله Tab/بازگردانی فوکوس و قفل اسکرول کشوی موبایل.
  - SEO: canonical صفحه اصلی، `og:url` در صفحات جزئیات خبر/اطلاعیه/رویداد، `robots: noindex` برای metadata «پیدا نشد» حوزه‌ها، و `width/height` برای `NewsImage` (کاهش CLS).
  - تست‌های QA: سربرگ‌های امنیتی/`no-store`/حذف `X-Powered-By`، canonical/OG/noindex، کارکرد لینک پرش با کیبورد در سایت و پنل، بررسی alt تصاویر/نام دسترس‌پذیر لینک‌ها و دکمه‌ها/برچسب کنترل‌های فرم/id تکراری/یک `h1` در ۶ صفحه عمومی و ۵ صفحه پنل، و احترام به `prefers-reduced-motion`.
- **مشاهده و مستندشده (رفع‌نشده):**
  - نبود CSP سراسری و HSTS در برنامه (بخش ۲).
  - `getClientIp` اولین مقدار `X-Forwarded-For` را باور می‌کند؛ پشت پراکسی معکوس باید این هدر توسط پراکسی بازنویسی/پاک شود وگرنه محدودسازی IP قابل جعل است.
  - `AuditLog` در سطح دیتابیس قابل تغییر است و recovery خودکار نیست (بخش ۳).
  - محدودیت‌های عملکردی/UI موجود در `README.md` (مثل ۲۰۰ بودن `notFound()` در صفحات `(panel)`، نبود حذف واقعی کاربر، نبود ایمیل/بازیابی رمز، جست‌وجوی regex ساده، عدم آزمون axe).
  - ممیزی دسترس‌پذیری E2E سبک و خودنوشته است (بدون axe-core یا تست screen reader)؛ ممیزی امنیتی یک penetration test مستقل نیست.
  - `NEXT_PUBLIC_SITE_URL` در زمان build درج می‌شود؛ تغییر آن نیازمند build/Deploy مجدد است (تست QA این را تأیید کرد).

## ۵. شواهد راستی‌آزمایی (۲۰۲۶‑۱۲‑۲۶)

- `npm run typecheck` ✅ · `npm run lint` ✅
- `npm test` ✅ (۱۷ فایل / ۱۷۰ تست)
- `npm run build` ✅ · `npm run test:e2e` ✅ (۵۵ تست: ۴۹ قبلی + ۶ QA)
- بیلد `demo` بدون `MONGODB_URI` ✅ · `npm run test:e2e:demo` ✅ (۱۵ تست: ۱۳ قبلی + ۲ QA)
- `npm audit --omit=dev` ✅ (۰ آسیب‌پذیری)
