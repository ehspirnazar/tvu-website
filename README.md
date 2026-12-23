# وب‌سایت دانشگاه ملی مهارت (TVU)

پروژه Full-Stack با **Next.js (App Router)**، **TypeScript**، **Tailwind CSS (نصب محلی)**، **MongoDB + Prisma** و **Auth.js**.
شامل وب‌سایت عمومی، پنل مدیریت، CRUD اخبار، جست‌وجو/فیلتر، صفحه‌بندی، گزارش فعالیت‌ها (Audit Log) و مدیریت حساب مدیر.

> این پروژه یک نمونه‌ی توسعه‌ای است و محتوای متنی آن (اخبار، آمار و اطلاعیه‌ها) داده‌ی نمونه است. پیش از انتشار رسمی باید محتوا و نشانی‌های واقعی جایگزین شوند.

## پشته فناوری

| بخش | فناوری |
|---|---|
| Framework | Next.js 16.5 (App Router, Server Components/Actions) |
| زبان | TypeScript 5.9 (strict) |
| استایل | Tailwind CSS 4.3 + فونت Vazirmatn (محلی) |
| دیتابیس / ORM | MongoDB Community (Replica Set تک‌گرهی) / Prisma 6.19.3 |
| احراز هویت | Auth.js (next-auth v5 beta) Credentials + JWT در کوکی HttpOnly |
| رمز عبور | Argon2id (`@node-rs/argon2`) |
| فرم‌ها | React Hook Form + Zod 4 + `@hookform/resolvers` |
| تم | next-themes (روشن / تاریک / سیستم) |
| تست | Vitest (واحد) + Playwright (End-to-End) |

نسخه‌های دقیق در `package.json` و `package-lock.json` ثبت شده‌اند.

## پیش‌نیازها

- **Node.js 22.12 یا بالاتر** و npm
- **MongoDB Community** (تست‌شده روی نسخه‌های 5.0.6 و 8.0؛ نسخه 8.0 توصیه می‌شود) — **Docker پیش‌نیاز نیست**
- نمونه‌ی MongoDB باید به‌صورت **Replica Set تک‌گرهی** (مثلاً `rs0`) اجرا شود؛ MongoDB Standalone از تراکنش‌های Prisma پشتیبانی نمی‌کند.
- MongoDB Compass اختیاری است.
- `mongosh` (MongoDB Shell) برای راه‌اندازی اولیه و بررسی نقش‌ها/داده‌ها.

> Prisma Migrate برای MongoDB وجود ندارد و `prisma db push` جای آن را گرفته است؛ Migrationهای قدیمی PostgreSQL از پروژه حذف شده‌اند.

---

## راه‌اندازی MongoDB روی ویندوز (بدون نیاز به Docker)

مسیر و پورت زیر فقط یک مثال است؛ می‌توانید مسیر دلخواه (مثلاً `C:\data\tvu-mongo`) و پورت آزاد دیگری انتخاب کنید. اگر روی سیستم‌تان MongoDB دیگری روی پورت `27017` در حال اجراست، از پورت و `dbPath` جداگانه استفاده کنید تا به داده‌های آن دست نزنید.

### ۱) آماده‌سازی مسیرها و فایل تنظیمات

در PowerShell (بدون نیاز به دسترسی Administrator):

```powershell
$root = "$env:LOCALAPPDATA\MongoDB\tvu-dev"
New-Item -ItemType Directory -Force "$root\db", "$root\log" | Out-Null

@"
storage:
  dbPath: '$($root.Replace('\','\\'))\db'
systemLog:
  destination: file
  path: '$($root.Replace('\','\\'))\log\mongod.log'
  logAppend: true
net:
  port: 27018
  bindIp: 127.0.0.1
replication:
  replSetName: rs0
"@ | Set-Content -Encoding ascii "$root\mongod.cfg"
```

اگر MongoDB را با نصب‌کننده MSI نصب کرده‌اید، `mongod.exe` معمولاً در `C:\Program Files\MongoDB\Server\<version>\bin` است. برای نصب بدون Administrator، ZIP رسمی MongoDB Community را در یک مسیر کاربری مثل `C:\Users\<user>\AppData\Local\Programs\MongoDB\Server\8.0` استخراج کنید.

### ۲) اجرای اولیه (بدون احراز هویت) و ساخت Replica Set

```powershell
$mongod = "C:\Program Files\MongoDB\Server\8.0\bin\mongod.exe"   # مسیر واقعی mongod.exe
$p = Start-Process -FilePath $mongod -ArgumentList "--config", "$root\mongod.cfg" -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 3

# اگر mongosh در PATH نیست، مسیر کامل mongosh.exe را بدهید
mongosh --quiet --port 27018 --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27018'}]})"

# چند لحظه صبر کنید تا گره Primary شود
mongosh --quiet --port 27018 --eval "var h=db.hello(); print('set='+h.setName+' primary='+h.isWritablePrimary)"
```

### ۳) ساخت نقش و کاربران

پروژه سه کاربر با دسترسی‌های تفکیک‌شده دارد. رمزهای قوی بسازید و آن‌ها را در `.env` هم قرار دهید (در صورت داشتن کاراکترهای خاص، در URL به‌صورت درصدی encode کنید):

```powershell
$env:TVU_APP_PASSWORD      = "APP_PASSWORD"
$env:TVU_MIGRATOR_PASSWORD = "MIGRATOR_PASSWORD"
$env:TVU_ADMIN_PASSWORD    = "ADMIN_DB_PASSWORD"

mongosh --quiet --port 27018 scripts/mongo-init.js
```

اسکریپت `scripts/mongo-init.js` قابل تکرار است و نقش/کاربران زیر را می‌سازد:

| کاربر | نقش | کاربرد |
|---|---|---|
| `tvu_app` | `tvuApp` (سفارشی) | کاربر Runtime برنامه: CRUD روی `AdminUser`، `Category`، `News`، `LoginAttempt`؛ روی `AuditLog` فقط `find` و `insert` |
| `tvu_migrator` | `dbOwner` روی دیتابیس `tvu` | فقط برای `db:push`، Seed و تغییر Schema/Index |
| `tvu_admin` | `root` روی `admin` | فقط راه‌اندازی اولیه، مدیریت کاربران و اتصال Compass |

### ۴) فعال‌سازی احراز هویت

ابتدا نمونه را متوقف کنید (اگر با `Start-Process` اجرا شده: `Stop-Process -Id $p.Id -Force`؛ اگر سرویس ویندوز است: `Stop-Service MongoDB`).

```powershell
$bytes = New-Object byte[] 756
[Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
[IO.File]::WriteAllText("$root\keyfile", [Convert]::ToBase64String($bytes), (New-Object Text.ASCIIEncoding))

@"
security:
  keyFile: '$root\keyfile'
  authorization: enabled
"@ | Add-Content -Encoding ascii "$root\mongod.cfg"

$p = Start-Process -FilePath $mongod -ArgumentList "--config", "$root\mongod.cfg" -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 4
```

> `keyFile` باید فقط برای کاربر جاری قابل خواندن باشد و هرگز Commit نشود. اگر MongoDB را به‌صورت سرویس نصب می‌کنید، همین بخش‌های `replication` و `security` را به `mongod.cfg` سرویس اضافه کنید و سرویس را ری‌استارت کنید (نیازمند Administrator).

بررسی اتصال با کاربر Runtime (از داخل پوشه پروژه، پس از تکمیل `.env`):

```powershell
mongosh --quiet $env:DATABASE_URL --eval "print('News=' + db.News.countDocuments())"
```

---

## تنظیم Environment (`.env`)

فایل `.env.example` را به `.env` کپی کنید و مقادیر را پر کنید:

```powershell
Copy-Item .env.example .env
```

| متغیر | توضیح |
|---|---|
| `DATABASE_URL` | نشانی MongoDB با کاربر Runtime (`tvu_app`)؛ `replicaSet=rs0&authSource=tvu&directConnection=true` |
| `MONGODB_MIGRATOR_URL` | نشانی با کاربر `tvu_migrator`؛ `npm run db:push` و `npm run db:seed` از آن استفاده می‌کنند |
| `MONGODB_ADMIN_URL` | اختیاری؛ نشانی کاربر `tvu_admin` برای Compass و کارهای مدیریتی |
| `AUTH_SECRET` | کلید تصادفی حداقل ۳۲ بایتی (مثلاً `openssl rand -base64 32`) |
| `AUTH_URL` | نشانی کامل برنامه؛ در Production باید با دامنه و https واقعی هم‌خوان باشد |
| `AUTH_TRUST_HOST` | پشت Reverse Proxy مقدار `true` |
| `ADMIN_USERNAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | حساب مدیر اولیه برای Seed (رمز حداقل ۱۰ کاراکتر با حروف بزرگ/کوچک، عدد و کاراکتر ویژه) |
| `NEXT_PUBLIC_SITE_URL` | نشانی عمومی سایت برای SEO، Open Graph و sitemap |

نمونه‌ی `DATABASE_URL`:

```text
mongodb://tvu_app:APP_PASSWORD@127.0.0.1:27018/tvu?replicaSet=rs0&authSource=tvu&directConnection=true&retryWrites=true&w=majority
```

> `AUTH_URL` را با پورتی که برنامه روی آن اجرا می‌شود هم‌خوان نگه دارید؛ در غیر این صورت ریدایرکت‌های خروج از حساب یا تغییر رمز به مقصد اشتباه می‌روند.

---

## نصب و اجرا

```powershell
# ۱) نصب وابستگی‌ها (postinstall دستور prisma generate را اجرا می‌کند)
npm install

# ۲) همگام‌سازی Collectionها و Indexها با MongoDB (با کاربر Migrator)
npm run db:push

# ۳) ساخت مدیر اولیه، دسته‌بندی‌ها و اخبار نمونه (قابل تکرار و Idempotent)
npm run db:seed

# ۴) اجرای برنامه
npm run dev        # http://localhost:3000
```

در محیط Production:

```powershell
npm run build
npm run start
```

### درباره Seed

- مدیر اولیه فقط در صورت نبودن ساخته می‌شود و در صورت وجود، تغییری نمی‌کند.
- دسته‌بندی‌ها با `upsert` همگام می‌شوند و اخبار نمونه فقط در صورت نبودن Slug ساخته می‌شوند.
- ساخت مدیر/خبر و AuditLog مربوط به آن‌ها داخل `$transaction` انجام می‌شود.
- در صورت نیاز به همگام‌سازی فیلد `deletedAt` روی داده‌های قدیمی MongoDB که این فیلد را ندارند، Seed آن را به `null` صریح تبدیل می‌کند.

---

## اتصال با MongoDB Compass

در Compass یک Connection جدید با یکی از نشانی‌های زیر بسازید:

- مشاهده/ویرایش داده‌ها: `mongodb://tvu_migrator:MIGRATOR_PASSWORD@127.0.0.1:27018/tvu?replicaSet=rs0&authSource=tvu&directConnection=true`
- مدیریت کامل: `mongodb://tvu_admin:ADMIN_DB_PASSWORD@127.0.0.1:27018/admin?replicaSet=rs0&authSource=admin&directConnection=true`
- فقط مشاهده‌ی محدود (همان دسترسی Runtime): `DATABASE_URL`

> کاربر Runtime روی `AuditLog` فقط `find`/`insert` دارد؛ اما `tvu_migrator` و `tvu_admin` دسترسی کامل دارند و می‌توانند لاگ‌ها را تغییر دهند. برای امنیت بیشتر، Compass را با کاربر محدود باز کنید یا از کاربر مدیریتی فقط در شرایط اضطراری استفاده کنید.

---

## ورود به پنل مدیریت

نشانی: `/admin/login` — با `ADMIN_USERNAME` یا `ADMIN_EMAIL` و `ADMIN_PASSWORD` وارد شوید. ثبت‌نام عمومی وجود ندارد.

| مسیر | کاربرد |
|---|---|
| `/admin/dashboard` | آمار کلی و آخرین تغییرات |
| `/admin/news` | فهرست، جست‌وجو و فیلتر اخبار |
| `/admin/news/new` | ایجاد خبر جدید |
| `/admin/news/[id]` | ویرایش، انتشار و حذف نرم |
| `/admin/logs` | گزارش فعالیت‌ها با فیلتر نوع عملیات و نمایش تفاوت قبل/بعد |
| `/admin/profile` | ویرایش نام کاربری/ایمیل و تغییر رمز عبور |

---

## جریان کار و امکانات

1. مدیر وارد پنل می‌شود ← ۲. خبر را می‌سازد (پیش‌نویس) یا منتشر می‌کند ← ۳. داده در MongoDB ذخیره و در همان تراکنش AuditLog ثبت می‌شود ← ۴. صفحه اصلی (`/`)، فهرست `/news` و جزئیات `/news/[slug]` با `revalidatePath` به‌روزرسانی می‌شوند.
2. فقط اخبار `PUBLISHED`، حذف‌نشده (`deletedAt: null`) و با `publishedAt` گذشته در سایت عمومی دیده می‌شوند.
3. حذف اخبار **نرم** است (`deletedAt` تنظیم می‌شود) و سابقه‌ی آن در AuditLog می‌ماند.
4. شناسه‌ها در MongoDB از نوع `ObjectId` هستند و ورودی‌های شناسه در Server Actionها و Zod اعتبارسنجی می‌شوند.

## امنیت و کنترل دسترسی

- کنترل دسترسی در `proxy.ts`، layout پنل و همه‌ی Server Actionها (`assertAdmin`) سمت سرور اعمال می‌شود.
- رمزها با Argon2id هش می‌شوند؛ محدودسازی تلاش‌های ناموفق ورود و تغییر رمز در دیتابیس (`LoginAttempt`) ذخیره می‌شود.
- با هر تغییر رمز، `tokenVersion` افزایش می‌یابد و همه‌ی نشست‌های قبلی باطل می‌شوند.
- ورودی‌ها با Zod اعتبارسنجی می‌شوند؛ خروجی محتوای خبر به‌صورت امن رندر می‌شود؛ کوکی نشست `HttpOnly` و `SameSite=Lax` است.
- **AuditLog**: برخلاف PostgreSQL که Trigger داشت، در MongoDB نقش سفارشی `tvuApp` فقط `find` و `insert` روی `AuditLog` می‌دهد؛ بنابراین تلاش Prisma برای `update`/`delete` لاگ‌ها با کاربر Runtime رد می‌شود (`P2010`). این محدودیت در سطح کاربر Runtime است و مدیر دیتابیس (`root`) می‌تواند آن را دور بزند.
- ثبت/ویرایش/حذف خبر یا حساب مدیر و ثبت AuditLog در یک `$transaction` انجام می‌شوند؛ اگر ثبت لاگ شکست بخورد، تغییر اصلی هم لغو می‌شود.
- هدرهای امنیتی (`X-Frame-Options`، `nosniff`، ...) و `Cache-Control: no-store` برای `/admin` فعال است.
- خطاهای اتصال دیتابیس در سمت سرور مدیریت می‌شوند و مقادیر حساس در پاسخ‌ها افشا نمی‌شوند.

---

## اسکریپت‌ها و تست‌ها

| دستور | توضیح |
|---|---|
| `npm run dev` | اجرای توسعه |
| `npm run build` | تولید Prisma Client و Build تولیدی |
| `npm run start` | اجرای نسخه Buildشده |
| `npm run lint` | ESLint |
| `npm run typecheck` | بررسی TypeScript (`tsc --noEmit`) |
| `npm run test` | تست‌های واحد Vitest |
| `npm run test:e2e` | تست‌های End-to-End با Playwright |
| `npm run db:push` | همگام‌سازی Schema و Indexها با MongoDB (`prisma db push` با کاربر Migrator) |
| `npm run db:seed` | Seed قابل تکرار |
| `npm run db:studio` | Prisma Studio (با `DATABASE_URL`) |

### اجرای End-to-End

پیش‌نیاز: `.env` معتبر، MongoDB در حال اجرا، اجرای `npm run db:push` و `npm run db:seed`، و Build موفق.

```powershell
npm run build
npx playwright install chromium
npm run test:e2e
```

- تست‌ها سرور Production را روی پورت `3100` اجرا می‌کنند و `AUTH_URL` را برای همان پورت تنظیم می‌کنند.
- اگر دانلود مرورگر Playwright در شبکه محدود بود، می‌توانید از Chrome نصب‌شده استفاده کنید:
  ```powershell
  $env:PLAYWRIGHT_CHROMIUM_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
  npm run test:e2e
  ```
- تست‌های E2E روی دیتابیس واقعی کار می‌کنند: ورود مدیر، قفل شدن پس از تلاش‌های ناموفق، چرخه کامل خبر (ایجاد، انتشار، نمایش عمومی، ویرایش، حذف نرم)، لاگ‌ها، داشبورد، جست‌وجو، پروفایل و تغییر رمز (با بازگرداندن رمز در پایان)، Dark Mode و Responsive. بهتر است روی دیتابیس توسعه اجرا شوند.

---

## ساختار پروژه

```text
prisma/            schema.prisma، seed.ts
scripts/           db-push.mjs، mongo-init.js، generate-covers.mjs
public/            images، fonts (Vazirmatn با مجوز OFL)
src/app/           (public)/ صفحات عمومی news و fields  |  admin/ ورود و پنل
src/components/    ui، layout، home، news، admin
src/lib/           auth، db، validations (Zod)، actions (Server Actions)، utils
src/services/      منطق خواندن داده (در سمت سرور)
src/content/       محتوای ثابت حوزه‌ها و خدمات
src/proxy.ts       محافظت از مسیرهای /admin
tests/             unit و e2e
```

---

## یادداشت‌های فنی و محدودیت‌ها

- **Replica Set الزامی است**: تراکنش‌های Prisma MongoDB روی Standalone اجرا نمی‌شوند؛ نمونه باید Replica Set باشد (تک‌گرهی کافی است).
- **بدون Migration**: `prisma migrate` برای MongoDB پشتیبانی نمی‌شود؛ از `npm run db:push` استفاده کنید. در Production قبل از `db push` از داده‌ها پشتیبان بگیرید.
- **`onDelete: Restrict`**: MongoDB کلید خارجی واقعی ندارد و Prisma این محدودیت را در سطح خود شبیه‌سازی می‌کند؛ در `create` بررسی کلید خارجی انجام نمی‌شود، بنابراین کد برنامه وجود دسته‌بندی را جداگانه بررسی می‌کند.
- **`deletedAt: null`**: در Prisma MongoDB فیلتر `{ deletedAt: null }` فقط با فیلد ذخیره‌نشده به‌صورت `null` صریح تطبیق می‌کند، نه فیلد ناموجود. کد برنامه هنگام ایجاد خبر `deletedAt: null` را صریح می‌نویسد و Seed داده‌های قدیمی بدون این فیلد را همگام می‌کند.
- **Audit Log**: غیرقابل‌تغییر بودن در برابر کاربر Runtime برنامه تضمین می‌شود؛ کاربران مدیریتی دیتابیس می‌توانند آن را تغییر دهند. برای حفظ کامل تاریخچه، دسترسی `root` را محدود نگه دارید.
- **انتقال داده از PostgreSQL**: این پروژه دیگر به PostgreSQL وابسته نیست و Migrationهای SQL قدیمی حذف شده‌اند. اگر داده‌ی واقعی PostgreSQL دارید، باید به‌صورت جداگانه Export و به MongoDB منتقل شود (Seed فقط داده‌ی نمونه می‌سازد).
- **دسترسی کاربران MongoDB**: `tvu_app` اجازه‌ی ساخت Index یا Collection جدید ندارد؛ همگام‌سازی Schema و Seed باید با `MONGODB_MIGRATOR_URL` انجام شود.
- **تست‌شده روی**: Windows، Node.js 26.15.1، MongoDB Community 5.0.6 (نمونه Replica Set جداگانه روی پورت 27018) و MongoDB Community 8.0.17 (نمونه Replica Set جداگانه روی پورت 27019؛ `db:push`، Seed، کوئری‌های Prisma، تراکنش و محدودیت AuditLog با موفقیت تست شد).
