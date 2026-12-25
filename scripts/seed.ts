/**
 * Seed قابل تکرار و ایمن:
 * - مدیر ارشد اولیه را در صورت نبود (با همان منطق setup) می‌سازد؛ در صورت وجود دست نمی‌زند.
 * - دسته‌ها، تنظیمات سایت و اخبار نمونه فقط در صورت نبود ساخته می‌شوند.
 * - هشدار: اخبار زیر «داده نمونه» هستند و از منبع رسمی دانشگاه نیستند.
 */
import { Types } from "mongoose";
import { loadProjectEnv, getValidatedMongoUri } from "./lib/load-env";
import { connectScriptDb, disconnectScriptDb } from "./lib/db";
import { ensureScriptIndexes } from "./lib/indexes";
import { ensurePrimarySuperAdmin } from "./lib/bootstrap-admin";
import { ensureSiteSettings } from "./lib/site-settings";
import { beginScriptAudit, commitScriptAudit, failScriptAudit } from "./lib/audit";
import { EducationCategory, News, NewsCategory, QuickLink } from "../src/models";
import { FIELDS } from "../src/content/fields";
import { SERVICES } from "../src/content/site";
import { getAppMode, EnvError } from "../src/lib/env";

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

async function main(): Promise<void> {
  loadProjectEnv();
  if (getAppMode() === "demo") throw new Error("Seed در حالت demo اجرا نمی‌شود.");
  let uri: string;
  try {
    uri = getValidatedMongoUri();
  } catch (err) {
    throw new Error(err instanceof EnvError ? err.message : "MONGODB_URI نامعتبر است.");
  }

  await connectScriptDb(uri);
  try {
    await ensureScriptIndexes();

    const admin = await ensurePrimarySuperAdmin({ interactive: false });
    console.log(
      admin.created
        ? `✔ حساب مدیر ارشد «${admin.username}» ساخته شد.`
        : `• حساب مدیر ارشد «${admin.username}» از قبل وجود دارد؛ تغییری داده نشد.`,
    );
    const adminId = new Types.ObjectId(admin.id);

    await ensureSiteSettings();
    console.log("✔ تنظیمات پیش‌فرض سایت آماده است.");

    const categoryIds = new Map<string, Types.ObjectId>();
    for (const c of categories) {
      await NewsCategory.updateOne(
        { slug: c.slug },
        { $setOnInsert: { name: c.name, slug: c.slug, description: null, order: 0, isActive: true } },
        { upsert: true, setDefaultsOnInsert: true },
      );
      const row = await NewsCategory.findOne({ slug: c.slug }).select("_id").lean<{ _id: Types.ObjectId } | null>();
      if (!row) throw new Error(`دسته‌بندی «${c.slug}» ساخته نشد.`);
      categoryIds.set(c.slug, row._id);
    }
    console.log(`✔ ${categories.length} دسته‌بندی آماده است.`);

    let fieldsCreated = 0;
    for (const [i, f] of FIELDS.entries()) {
      const res = await EducationCategory.updateOne(
        { slug: f.slug },
        {
          $setOnInsert: {
            title: f.title,
            slug: f.slug,
            summary: f.summary,
            description: f.description,
            skills: f.skills,
            icon: f.icon,
            image: null,
            order: (i + 1) * 10,
            isActive: true,
          },
        },
        { upsert: true, setDefaultsOnInsert: true },
      );
      if (res.upsertedCount > 0) fieldsCreated++;
    }
    console.log(`✔ ${fieldsCreated} sample education categories created (${FIELDS.length - fieldsCreated} already existed).`);

    let linksCreated = 0;
    for (const [i, s] of SERVICES.entries()) {
      const res = await QuickLink.updateOne(
        { href: s.href },
        {
          $setOnInsert: {
            title: s.title,
            description: s.description,
            href: s.href,
            host: s.host,
            icon: s.icon,
            order: (i + 1) * 10,
            isActive: true,
            openInNewTab: true,
          },
        },
        { upsert: true, setDefaultsOnInsert: true },
      );
      if (res.upsertedCount > 0) linksCreated++;
    }
    console.log(`✔ ${linksCreated} sample quick links created (${SERVICES.length - linksCreated} already existed).`);

    let created = 0;
    for (const n of news) {
      if (await News.exists({ slug: n.slug })) continue;
      const content = n.body.join("\n\n");
      const publishedAt = daysAgo(n.ago);
      const categoryId = categoryIds.get(n.category);
      if (!categoryId) throw new Error(`دسته‌بندی «${n.category}» یافت نشد.`);
      const newsId = new Types.ObjectId();
      const audit = await beginScriptAudit({
        actorId: adminId,
        action: "CREATE",
        entityType: "News",
        entityId: newsId,
        description: `ایجاد خبر نمونه «${n.title}» توسط Seed`,
        after: { title: n.title, slug: n.slug, status: "PUBLISHED" },
      });
      try {
        await News.create({
          _id: newsId,
          title: n.title,
          slug: n.slug,
          excerpt: n.excerpt,
          content,
          contentText: content,
          contentFormat: "plain",
          image: n.image,
          publisher: "داده نمونه — غیررسمی",
          status: "PUBLISHED",
          isFeatured: n.isFeatured,
          publishedAt,
          deletedAt: null,
          categoryId,
          authorId: adminId,
          updatedById: adminId,
          lastAuditId: audit.auditId,
          appliedAuditIds: [audit.auditId],
        });
        await commitScriptAudit(audit.auditId);
      } catch (err) {
        await failScriptAudit(audit.auditId, err);
        throw err;
      }
      created++;
    }
    console.log(`✔ ${created} خبر نمونه ساخته شد (${news.length - created} مورد از قبل وجود داشت).`);
  } finally {
    await disconnectScriptDb();
  }
}

main().catch((err) => {
  console.error("✖ Seed ناموفق بود:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
