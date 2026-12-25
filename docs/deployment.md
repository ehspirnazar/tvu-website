# راهنمای استقرار — وب‌سایت دانشگاه ملی مهارت (نسخه ۲)

این سند دو مسیر استقرار پشتیبانی‌شده را توضیح می‌دهد: **Vercel در حالت نمایشی (`APP_MODE=demo`)** و **سرور/VPS در حالت کامل (`APP_MODE=local`)**. پیش از استقرار، `README.md` و `docs/security.md` را بخوانید.

## ۱. انتخاب حالت

| نیاز | حالت | میزبان پیشنهادی |
| --- | --- | --- |
| نمایش سایت و پنل بدون دیتابیس، بدون نوشتن روی فایل‌سیستم | `APP_MODE=demo` | Vercel (یا هر میزبان Next.js) |
| CMS کامل، ورود مدیر، آپلود رسانه، AuditLog | `APP_MODE=local` | VPS/سرور با دیسک پایدار + MongoDB standalone محلی |

> حالت `local` روی Vercel پشتیبانی **نمی‌شود**: ذخیره‌سازی رسانه در `storage/uploads` روی فایل‌سیستم serverless پایدار نیست و اسکریپت‌های V2 فقط MongoDB محلی standalone (`127.0.0.1:27017`) را می‌پذیرند. برای CMS واقعی از VPS/سرور استفاده کنید.

## ۲. استقرار روی Vercel (حالت demo)

1. مخزن را به Vercel متصل کنید. Framework Preset: **Next.js**؛ Build Command: `npm run build`؛ Install Command: پیش‌فرض (`npm install`/`npm ci`)؛ Node.js: نسخه ۲۲ یا بالاتر (`engines` پروژه `>=22.12.0` است).
2. در **Settings → Environment Variables** برای Production (و در صورت نیاز Preview) این مقادیر را تنظیم کنید:

| متغیر | مقدار پیشنهادی | الزام |
| --- | --- | --- |
| `APP_MODE` | `demo` | بله |
| `NEXT_PUBLIC_SITE_URL` | `https://<your-domain>` | بله (پیش از build تنظیم شود) |
| `AUTH_SECRET` | رشته تصادفی حداقل ۳۲ بایت (hex) | برای مسیر `/api/auth/*` لازم است |
| `AUTH_URL` | `https://<your-domain>` | توصیه‌شده |
| `AUTH_TRUST_HOST` | `true` | توصیه‌شده |
| `MONGODB_URI` | تنظیم **نشود** | — |
| `MEDIA_STORAGE_DIR` | تنظیم نشود | — |
| `SUPER_ADMIN_*` | تنظیم نشود | — |

تولید `AUTH_SECRET`:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

3. Deploy کنید. در حالت `demo` بیلد بدون `MONGODB_URI` و بدون اتصال به دیتابیس کامل می‌شود؛ صفحات عمومی/پنل/نقشه سایت پویا یا ثابت بدون DB هستند و هیچ نوشتنی روی فایل‌سیستم انجام نمی‌شود.
4. بررسی پس از استقرار:
   - `/`، `/news`، `/announcements`، `/events`، `/fields/ict` و جزئیات نمونه باز شوند.
   - `/admin/login` فقط پیام «حالت نمایشی — ورود غیرفعال است» را نشان دهد (بدون فرم).
   - `/admin/dashboard` بدون ورود باز شود، بنر `demo-readonly-banner` و بج «فقط‌خواندنی (Demo)» را داشته باشد و هیچ فرم/کنترل نوشتنی نداشته باشد.
   - `/sitemap.xml` و `/robots.txt` شامل دامنه واقعی باشند (اگر `localhost:3000` دیدید، `NEXT_PUBLIC_SITE_URL` را تنظیم و دوباره deploy کنید).
   - هدرهای امنیتی (`X-Content-Type-Options: nosniff`، `X-Frame-Options: DENY`، ...) فعال باشند.

**نکته‌های demo روی Vercel:**

- `NEXT_PUBLIC_SITE_URL` در زمان build در URLهای canonical/OG/sitemap درج می‌شود؛ تغییر آن نیازمند Deploy مجدد است.
- داده‌های نمایشی از fixtureهای `src/lib/demo/fixtures.ts` می‌آیند؛ تاریخ‌ها ثابت‌اند (از جمله انقضای یکی از اطلاعیه‌ها در ۲۰۳۰‑۱۲‑۳۱). برای تغییر محتوا باید fixtureها ویرایش و دوباره deploy شوند.
- `AUTH_SECRET` فقط برای پاسخ‌دهی مسیر `/api/auth/*` لازم است؛ صفحات عمومی و پنل نمایشی به آن وابسته نیستند، اما نبودش در لاگ Auth.js هشدار می‌دهد.
- در demo، `/api/media/*` همیشه ۴۰۴ است و رسانه‌های آپلودی سرو نمی‌شوند؛ تصاویر نمونه از `public/images/news-*.svg` می‌آیند.
- فایل‌سیستم Vercel موقتی است؛ حتی در حالت local هم نمی‌توان روی آن رسانه ذخیره کرد.

## ۳. استقرار روی VPS/سرور (حالت local — CMS کامل)

### پیش‌نیازها

- Node.js 22.12+ و npm
- MongoDB Community 9 در حالت **standalone** (بدون Replica Set) روی `127.0.0.1:27017`؛ MongoDB نباید از بیرون قابل دسترسی باشد (bind به loopback و فایروال).
- دیسک پایدار برای `storage/uploads` (خارج از `public` و خارج از مسیرهای موقت)
- پراکسی معکوس با TLS (مثل Nginx یا Caddy) و دامنه واقعی

### مراحل

```bash
# 1) دریافت کد و نصب دقیق وابستگی‌ها
git clone <repo-url> /var/www/tvu-website
cd /var/www/tvu-website
npm ci

# 2) ساخت .env.local و راه‌اندازی اولیه (فقط در نبود .env.local فایل می‌سازد)
#    پیش از این مرحله می‌توانید SUPER_ADMIN_USERNAME/EMAIL/PASSWORD را در محیط تنظیم کنید
#    یا اجازه دهید setup به‌صورت تعاملی بپرسد.
npm run setup
npm run doctor
# اختیاری: npm run db:seed

# 3) ویرایش .env.local برای production (هرگز commit نشود)
#    APP_MODE=local
#    MONGODB_URI=mongodb://127.0.0.1:27017/tvu_website_v2
#    AUTH_SECRET=<random 32-byte hex>
#    AUTH_URL=https://<your-domain>
#    AUTH_TRUST_HOST=true
#    NEXT_PUBLIC_SITE_URL=https://<your-domain>
#    MEDIA_STORAGE_DIR=./storage/uploads

# 4) Build با NEXT_PUBLIC_SITE_URL نهایی (چون در زمان build درج می‌شود)
npm run build

# 5) اجرا (نمونه با systemd یا pm2)
npm start
```

- **مالکیت پوشه‌ها:** کاربر اجرای برنامه باید به `storage/uploads` دسترسی نوشتن داشته باشد؛ آن را با کاربر/گروه مناسب (`chown`/`chmod`) تنظیم کنید و از قرار دادن آن در `public` خودداری کنید.
- **`NEXT_PUBLIC_SITE_URL`:** قبل از `npm run build` روی دامنه نهایی تنظیم شود؛ وگرنه canonical/OG/sitemap/robots آدرس اشتباه (مثلاً `http://localhost:3000`) تولید می‌کنند.
- **پراکسی معکوس:** هدرهای `Host`، `X-Forwarded-Proto` و `X-Forwarded-For` را به Next.js برسانید تا Auth.js و محدودسازی نرخ ورود IP درست کار کنند. نمونه کوتاه Nginx:

```nginx
server {
    listen 443 ssl http2;
    server_name example.ac.ir;

    client_max_body_size 8m; # سقف آپلود ۵ مگابایت + سربار multipart

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

- **اجرای پایدار (نمونه systemd):**

```ini
[Unit]
Description=TVU Website v2
After=network.target mongod.service

[Service]
Type=simple
WorkingDirectory=/var/www/tvu-website
ExecStart=/usr/bin/npm start
Restart=always
User=www-data
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

- **مدیریت حساب:** تغییر رمز در «پروفایل من» همه نشست‌های قبلی را باطل می‌کند (`tokenVersion`). حذف واقعی کاربر وجود ندارد؛ کاربران فقط غیرفعال می‌شوند. حساب `SUPER_ADMIN` یگانه است و غیرفعال‌سازی آن مسدود است.
- **تنظیمات رسانه:** آپلود فقط JPEG/PNG/WebP تا ۵ مگابایت با بررسی Magic Bytes پذیرفته می‌شود؛ `experimental.serverActions.bodySizeLimit` در `next.config.ts` برابر `6mb` است. سقف پراکسی معکوس باید از این مقدار بزرگ‌تر باشد.

## ۴. پشتیبان‌گیری و بازیابی

- **پایگاه داده:**

```bash
mongodump --uri="mongodb://127.0.0.1:27017/tvu_website_v2" --out=/backups/tvu/$(date +%F)
# بازیابی:
mongorestore --uri="mongodb://127.0.0.1:27017/tvu_website_v2" --drop /backups/tvu/<date>
```

- **رسانه‌ها:** پوشه `storage/uploads` (و هنگام بازیابی، همگام‌سازی آن با دیتابیس تا `MediaAsset`ها به فایل‌های موجود اشاره کنند).
- **سازگاری Audit:** چون MongoDB standalone تراکنش ندارد، بین ثبت Audit و اعمال تغییر/اعلان ممکن است قطعی رخ دهد. `recoverPendingAudits` برای تعیین‌تکلیف لاگ‌های `PENDING` وجود دارد اما **زمان‌بند خودکار ندارد** و باید در سناریوی بازیابی به‌صورت دستی/عملیاتی فراخوانی شود؛ گزارش فعالیت‌های پنل فقط لاگ‌های `COMMITTED` را نشان می‌دهد.

## ۵. به‌روزرسانی نسخه

```bash
git pull
npm ci
npm run build
# restart سرویس (systemctl restart tvu-website یا pm2 restart ...)
```

- پس از هر `npm run test:e2e:demo` (که `.next` را با بیلد demo بازنویسی می‌کند)، برای محیط local دوباره `npm run build` با محیط عادی اجرا کنید.
- تغییر متغیرهای `NEXT_PUBLIC_*` نیازمند build/restart مجدد است.

## ۶. چک‌لیست پس از استقرار

- [ ] HTTPS فعال و دامنه واقعی در `AUTH_URL` و `NEXT_PUBLIC_SITE_URL` (در زمان build) تنظیم شده است.
- [ ] در حالت demo: `/admin/login` فرم ورود ندارد و `/admin/dashboard` بدون ورود با بنر فقط‌خواندنی باز می‌شود؛ هیچ `MONGODB_URI` یا راز دیگری در Environment تنظیم نشده و در HTML افشا نمی‌شود.
- [ ] در حالت local: `npm run doctor` سبز است؛ ورود مدیر و تغییر رمز کار می‌کند؛ `/admin` بدون نشست به `/admin/login` هدایت می‌شود.
- [ ] هدرهای امنیتی روی پاسخ‌ها وجود دارند و `X-Powered-By` حذف شده است؛ `/admin/*` هدر `Cache-Control: no-store` دارد.
- [ ] `robots.txt` مسیرهای `/admin` و `/api` را disallow می‌کند و `sitemap.xml` آدرس‌های دامنه واقعی را دارد.
- [ ] پشتیبان‌گیری MongoDB و `storage/uploads` زمان‌بندی شده است.
- [ ] در production، `AUTH_SECRET` قوی و یکتا است و `.env.local` خارج از Git نگهداری می‌شود.

## ۷. عیب‌یابی

| نشانه | علت محتمل | راه حل |
| --- | --- | --- |
| `APP_MODE_INVALID` | مقدار `APP_MODE` غیر از `local`/`demo` | مقدار را اصلاح کنید. |
| `MONGODB_URI ... is not set` در local | `.env.local` ساخته نشده یا در دسترس نیست | `npm run setup` و بررسی `.env.local` |
| `MissingSecret` در `/api/auth/*` | نبود `AUTH_SECRET` (در demo هم برای این مسیر لازم است) | `AUTH_SECRET` تنظیم و restart/deploy کنید. |
| canonical/OG با `localhost:3000` | `NEXT_PUBLIC_SITE_URL` زمان build تنظیم نبوده | مقدار را تنظیم و `npm run build`/Deploy مجدد کنید. |
| خروجی اشتباه `/admin` پس از تست demo | `npm run test:e2e:demo` پوشه `.next` را با بیلد demo بازنویسی کرده | `npm run build` با محیط عادی و restart. |
| ورود ناموفق در demo | ورود مدیر در demo عمداً غیرفعال است | این رفتار مورد انتظار است؛ از `/admin/dashboard` نمایشی استفاده کنید. |
| `notFound()` پنل با کد ۲۰۰ | استریم شدن صفحات `(panel)` به‌دلیل `loading.tsx` | UI not-found و `noindex` نمایش داده می‌شود؛ این یک محدودیت شناخته‌شده است (فهرست‌های گروه `(list)` ۴۰۴ واقعی می‌دهند). |
| آپلود تصویر با خطای حجم/فرمت | سقف ۵MB یا نوع غیرمجاز (فقط JPEG/PNG/WebP) | فایل مجاز با حجم کمتر انتخاب کنید؛ سقف پراکسی معکوس را هم بررسی کنید. |
