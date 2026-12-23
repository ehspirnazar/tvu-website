/**
 * Seed قابل تکرار: حساب مدیر از متغیرهای محیطی ساخته می‌شود (در صورت وجود، دست‌نخورده می‌ماند)،
 * دسته‌ها و اخبار نمونه فقط در صورت نبود ساخته می‌شوند.
 * هشدار: اخبار زیر «داده نمونه» هستند و از منبع رسمی دانشگاه نیستند.
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { hashPassword } from "../src/lib/auth/password-core";
import { passwordRule } from "../src/lib/validations/common";
import { emailRule, usernameRule } from "../src/lib/validations/profile";

const env = z
  .object({
    DATABASE_URL: z.string().min(1, "DATABASE_URL تنظیم نشده است."),
    ADMIN_USERNAME: usernameRule,
    ADMIN_EMAIL: emailRule,
    ADMIN_PASSWORD: passwordRule,
  })
  .safeParse(process.env);

if (!env.success) {
  console.error("✖ متغیرهای محیطی Seed نامعتبر هستند:");
  for (const issue of env.error.issues) console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  process.exit(1);
}

// Seed به ساخت Collection/Index و نوشتن AuditLog نیاز دارد؛ در صورت تنظیم، از کاربر Migrator استفاده می‌کند.
const databaseUrl = process.env.MONGODB_MIGRATOR_URL || env.data.DATABASE_URL;
if (!/^mongodb(\+srv)?:\/\//.test(databaseUrl)) {
  console.error("✖ DATABASE_URL یا MONGODB_MIGRATOR_URL باید یک نشانی معتبر MongoDB باشد.");
  process.exit(1);
}
const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });

const NOTE = "این خبر نمونه برای نمایش اولیه پروژه است و از منبع رسمی دانشگاه نیست؛ از پنل مدیریت آن را ویرایش یا حذف کنید.";
const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 3600_000);

const categories = [
  { name: "اطلاعیه", slug: "announcement" },
  { name: "رویداد", slug: "event" },
  { name: "آموزش", slug: "education" },
  { name: "فراخوان", slug: "call" },
];

const news = [
  {
    slug: "skills-employment-forum",
    category: "event",
    title: "نشست «مهارت و اشتغال»؛ گفت‌وگوی دانشجویان با فعالان صنعت",
    excerpt: "در این نشست نمونه، دانشجویان با کارفرمایان و مهارت‌آموختگان درباره مسیر ورود به بازار کار گفت‌وگو می‌کنند.",
    image: "/images/news-forum.svg",
    isFeatured: true,
    ago: 1,
    body: [
      NOTE,
      "## چرا این نشست؟\nدانشجویان مهارتی بیش از هر چیز به تجربه‌ی نزدیک از محیط کار نیاز دارند. در این نشست نمونه، فعالان صنعت درباره‌ی مهارت‌هایی صحبت می‌کنند که کارفرمایان در استخدام به آن‌ها توجه دارند.",
      "- معرفی مسیرهای شغلی رشته‌های فنی و حرفه‌ای\n- پرسش و پاسخ آزاد با کارفرمایان\n- معرفی فرصت‌های کارآموزی",
      "جزئیات زمان و مکان در نسخه‌ی واقعی خبر توسط روابط عمومی تکمیل می‌شود.",
    ],
  },
  {
    slug: "ict-workshop-launch",
    category: "education",
    title: "راه‌اندازی کارگاه فناوری اطلاعات با تمرکز بر شبکه و امنیت",
    excerpt: "کارگاه نمونه‌ی فناوری اطلاعات برای تمرین عملی شبکه، سرور و امنیت در کنار درس‌های نظری معرفی می‌شود.",
    image: "/images/news-ict.svg",
    isFeatured: false,
    ago: 3,
    body: [
      NOTE,
      "کارگاه‌های عملی، بخش اصلی آموزش مهارتی هستند. در این خبر نمونه، چیدمان یک کارگاه شبکه و ساختار تمرین‌های آن توضیح داده می‌شود.",
      "## تمرین‌های کارگاهی\n- پیکربندی تجهیزات شبکه\n- راه‌اندازی و ایمن‌سازی سرور\n- عیب‌یابی خطاهای رایج",
    ],
  },
  {
    slug: "course-registration-guide",
    category: "announcement",
    title: "راهنمای انتخاب واحد نیمسال جدید برای دانشجویان",
    excerpt: "مراحل انتخاب واحد، حذف و اضافه و پرداخت شهریه به‌صورت گام‌به‌گام در این اطلاعیه‌ی نمونه مرور می‌شود.",
    image: "/images/news-registration.svg",
    isFeatured: false,
    ago: 5,
    body: [
      NOTE,
      "دانشجویان پیش از شروع انتخاب واحد باید وضعیت مالی و آموزشی خود را در سامانه‌ی آموزشی بررسی کنند.",
      "## گام‌ها\n- ورود به سامانه‌ی آموزشی\n- بررسی دروس پیشنهادی و پیش‌نیازها\n- ثبت نهایی و دریافت تأییدیه",
      "برای اطلاع از زمان‌بندی رسمی، همیشه به اطلاعیه‌های سایت اصلی دانشگاه مراجعه کنید.",
    ],
  },
  {
    slug: "industrial-visit",
    category: "event",
    title: "بازدید دانشجویان از خط تولید یک واحد صنعتی",
    excerpt: "گزارش نمونه‌ای از بازدید میدانی دانشجویان رشته‌های مکانیک و برق از یک واحد تولیدی.",
    image: "/images/news-factory.svg",
    isFeatured: false,
    ago: 8,
    body: [
      NOTE,
      "بازدید میدانی فرصتی است تا دانشجویان آموخته‌های کارگاهی را در مقیاس صنعتی ببینند.",
      "## آنچه دانشجویان دیدند\n- خط مونتاژ و کنترل کیفیت\n- ایمنی در محیط تولید\n- نقش فناوری‌های نوین در بهره‌وری",
    ],
  },
  {
    slug: "instructor-call",
    category: "call",
    title: "فراخوان همکاری با مدرسان مهارتی",
    excerpt: "فراخوان نمونه برای دعوت از متخصصان صنعت جهت همکاری به‌عنوان مدرس مهارتی در آموزشکده‌ها.",
    image: "/images/news-call.svg",
    isFeatured: false,
    ago: 11,
    body: [
      NOTE,
      "دانشگاه‌های مهارتی به مدرسانی نیاز دارند که تجربه‌ی کار واقعی داشته باشند.",
      "## شرایط عمومی نمونه\n- سابقه‌ی کاری مرتبط\n- توانایی آموزش عملی\n- آمادگی همکاری با آموزشکده‌ها",
    ],
  },
  {
    slug: "workshop-safety-training",
    category: "education",
    title: "کارگاه آموزشی ایمنی در محیط‌های فنی و کارگاهی",
    excerpt: "اصول ایمنی فردی، استفاده از تجهیزات حفاظتی و واکنش در شرایط اضطراری در این کارگاه نمونه مرور می‌شود.",
    image: "/images/news-safety.svg",
    isFeatured: false,
    ago: 14,
    body: [
      NOTE,
      "ایمنی پیش‌شرط هر کار فنی است. این کارگاه نمونه، عادت‌های ایمن را از ابتدای دوره آموزش می‌دهد.",
      "## سرفصل‌ها\n- تجهیزات حفاظت فردی\n- شناسایی خطرهای کارگاهی\n- کمک‌های اولیه و خروج اضطراری",
    ],
  },
];

async function main() {
  const { ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = env.data!;
  const username = ADMIN_USERNAME.toLowerCase();

  let admin = await prisma.adminUser.findFirst({ where: { OR: [{ username }, { email: ADMIN_EMAIL }] } });
  if (admin) {
    console.log(`• حساب مدیر «${admin.username}» از قبل وجود دارد؛ تغییری داده نشد.`);
  } else {
    const passwordHash = await hashPassword(ADMIN_PASSWORD);
    admin = await prisma.$transaction(async (tx) => {
      const created = await tx.adminUser.create({
        data: { username, email: ADMIN_EMAIL, passwordHash, role: "ADMIN" },
      });
      await tx.auditLog.create({
        data: {
          actorId: created.id,
          action: "CREATE",
          entityType: "AdminUser",
          entityId: created.id,
          description: "ساخت حساب مدیر اولیه توسط Seed",
          afterData: { username: created.username, email: created.email },
        },
      });
      return created;
    });
    console.log(`✔ حساب مدیر «${username}» ساخته شد.`);
  }

  const catIds = new Map<string, string>();
  for (const c of categories) {
    const row = await prisma.category.upsert({ where: { slug: c.slug }, create: c, update: {} });
    catIds.set(c.slug, row.id);
  }
  console.log(`✔ ${categories.length} دسته‌بندی آماده است.`);

  // در MongoDB فیلد null ذخیره‌نشده با فیلتر { deletedAt: null } تطبیق نمی‌کند؛ داده‌های قدیمی را همگام می‌کنیم.
  const normalized = await prisma.news.updateMany({
    where: { deletedAt: { isSet: false } },
    data: { deletedAt: null },
  });
  if (normalized.count > 0) console.log(`• فیلد deletedAt برای ${normalized.count} خبر قدیمی تنظیم شد.`);

  let created = 0;
  for (const n of news) {
    if (await prisma.news.findUnique({ where: { slug: n.slug } })) continue;
    await prisma.$transaction(async (tx) => {
      const row = await tx.news.create({
        data: {
          title: n.title,
          slug: n.slug,
          excerpt: n.excerpt,
          content: n.body.join("\n\n"),
          image: n.image,
          publisher: "داده نمونه — غیررسمی",
          status: "PUBLISHED",
          isFeatured: n.isFeatured,
          publishedAt: daysAgo(n.ago),
          deletedAt: null,
          categoryId: catIds.get(n.category)!,
          createdById: admin.id,
          updatedById: admin.id,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "CREATE",
          entityType: "News",
          entityId: row.id,
          description: `ایجاد خبر نمونه «${row.title}» توسط Seed`,
          afterData: { title: row.title, slug: row.slug, status: row.status },
        },
      });
    });
    created++;
  }
  console.log(`✔ ${created} خبر نمونه ساخته شد (${news.length - created} مورد از قبل وجود داشت).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
