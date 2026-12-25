import type { AnnouncementPriority, AuditAction, ContentFormat, NewsStatus } from "@/models/enums";
import { isAnnouncementPublic } from "@/lib/content/public-visibility";
import { normalizePersian } from "@/lib/utils/persian";

/**
 * داده‌های نمونه ثابت حالت demo.
 * تاریخ‌ها و شناسه‌ها عمداً قطعی‌اند تا خروجی صفحات بین رندرها/اجراها یکسان بماند
 * و هیچ وابستگی به MongoDB یا ساعت سیستم نداشته باشد.
 */

const dt = (iso: string) => new Date(iso);

export type DemoNewsCategory = {
  id: string;
  name: string;
  slug: string;
};

export type DemoNews = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  contentText: string;
  contentFormat: ContentFormat;
  image: string | null;
  publisher: string;
  status: NewsStatus;
  isFeatured: boolean;
  categoryId: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  authorId: string;
  updatedById: string;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  reviewNote: string | null;
};

export type DemoAnnouncement = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  contentText: string;
  contentFormat: ContentFormat;
  image: string | null;
  priority: AnnouncementPriority;
  isPinned: boolean;
  status: NewsStatus;
  publishedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  authorId: string;
};

export type DemoEvent = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  contentText: string;
  contentFormat: ContentFormat;
  image: string | null;
  status: NewsStatus;
  startAt: Date;
  endAt: Date | null;
  location: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  authorId: string;
};

export type DemoAuditLog = {
  id: string;
  action: AuditAction;
  entityType: string;
  description: string;
  createdAt: Date;
  actor: { username: string };
};

/** هویت ثابت مدیر نمایشی (فقط برای نمایش پوسته/داشبورد؛ بدون رمز و بدون مجوز نوشتن). */
export const DEMO_ADMIN = {
  id: "demo-admin",
  username: "demo",
  email: "demo@example.invalid",
  role: "ADMIN" as const,
  permissions: [] as const,
  mustChangePassword: false,
  createdAt: dt("2026-01-01T00:00:00.000Z"),
  lastLoginAt: null as Date | null,
  previousLoginAt: null as Date | null,
};

export const DEMO_NEWS_CATEGORIES: DemoNewsCategory[] = [
  { id: "demo-cat-ict", name: "فناوری اطلاعات", slug: "ict" },
  { id: "demo-cat-skills", name: "مهارت‌آموزی", slug: "skills" },
  { id: "demo-cat-student", name: "امور دانشجویی", slug: "student" },
  { id: "demo-cat-events", name: "رویدادهای دانشگاهی", slug: "events" },
];

export const DEMO_NEWS: DemoNews[] = [
  {
    id: "demo-news-1",
    title: "آغاز ثبت‌نام جشنواره مهارت‌آموزی دانشگاه ملی مهارت",
    slug: "demo-news-skills-festival",
    excerpt:
      "جشنواره سالانه مهارت‌آموزی با حضور هنرجویان و دانشجویان آموزشکده‌ها و دانشکده‌های فنی و حرفه‌ای برگزار می‌شود.",
    content:
      "<h2>جشنواره مهارت‌آموزی آغاز شد</h2>" +
      "<p>ثبت‌نام سالانه <strong>جشنواره مهارت‌آموزی</strong> دانشگاه ملی مهارت برای همه رشته‌های فنی و حرفه‌ای آغاز شد. شرکت‌کنندگان می‌توانند آثار و پروژه‌های کارگاهی خود را در قالب نمونه‌کار ارائه کنند.</p>" +
      "<ul><li>ثبت‌نام از طریق سامانه آموزشی دانشگاه</li><li>مهلت ارسال آثار تا پایان دی‌ماه</li><li>داوری در دو مرحله استانی و ملی</li></ul>" +
      "<p>اطلاعات تکمیلی در <a href=\"https://tvu.ac.ir\" target=\"_blank\" rel=\"noopener noreferrer\">وب‌سایت رسمی دانشگاه</a> منتشر می‌شود.</p>",
    contentText:
      "جشنواره مهارت‌آموزی آغاز شد ثبت‌نام سالانه جشنواره مهارت‌آموزی دانشگاه ملی مهارت برای همه رشته‌های فنی و حرفه‌ای آغاز شد. شرکت‌کنندگان می‌توانند آثار و پروژه‌های کارگاهی خود را در قالب نمونه‌کار ارائه کنند. ثبت‌نام از طریق سامانه آموزشی دانشگاه مهلت ارسال آثار تا پایان دی‌ماه داوری در دو مرحله استانی و ملی اطلاعات تکمیلی در وب‌سایت رسمی دانشگاه منتشر می‌شود.",
    contentFormat: "html",
    image: "/images/news-forum.svg",
    publisher: "روابط عمومی دانشگاه",
    status: "PUBLISHED",
    isFeatured: true,
    categoryId: "demo-cat-skills",
    publishedAt: dt("2026-12-20T08:00:00.000Z"),
    createdAt: dt("2026-12-19T10:00:00.000Z"),
    updatedAt: dt("2026-12-20T08:00:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
    updatedById: "demo-admin",
    submittedAt: dt("2026-12-19T12:00:00.000Z"),
    reviewedAt: dt("2026-12-20T07:30:00.000Z"),
    reviewNote: null,
  },
  {
    id: "demo-news-2",
    title: "برگزاری کارگاه تخصصی شبکه و امنیت اطلاعات",
    slug: "demo-news-ict-workshop",
    excerpt:
      "کارگاه عملی طراحی و مدیریت شبکه با تمرکز بر ایمنی زیرساخت‌ها در دانشکده فناوری اطلاعات برگزار شد.",
    content:
      "<p>کارگاه تخصصی شبکه و امنیت اطلاعات با حضور دانشجویان رشته فناوری اطلاعات در آزمایشگاه شبکه برگزار شد.</p>" +
      "<p>در این کارگاه، پیکربندی امن سرویس‌ها، مدیریت دسترسی‌ها و اصول پایش شبکه به‌صورت عملی تمرین شد.</p>",
    contentText:
      "کارگاه تخصصی شبکه و امنیت اطلاعات با حضور دانشجویان رشته فناوری اطلاعات در آزمایشگاه شبکه برگزار شد. در این کارگاه، پیکربندی امن سرویس‌ها، مدیریت دسترسی‌ها و اصول پایش شبکه به‌صورت عملی تمرین شد.",
    contentFormat: "html",
    image: "/images/news-ict.svg",
    publisher: "روابط عمومی دانشگاه",
    status: "PUBLISHED",
    isFeatured: false,
    categoryId: "demo-cat-ict",
    publishedAt: dt("2026-12-16T09:30:00.000Z"),
    createdAt: dt("2026-12-15T09:00:00.000Z"),
    updatedAt: dt("2026-12-16T09:30:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
    updatedById: "demo-admin",
    submittedAt: null,
    reviewedAt: null,
    reviewNote: null,
  },
  {
    id: "demo-news-3",
    title: "تمدید ساعات کاری کتابخانه مرکزی در ایام آزمون‌ها",
    slug: "demo-news-library",
    excerpt:
      "کتابخانه مرکزی و سالن‌های مطالعه دانشگاه در روزهای پیش از آزمون‌های پایان ترم تا ساعت ۲۲ باز خواهند بود.",
    content:
      "کتابخانه مرکزی دانشگاه در ایام آزمون‌های پایان ترم تا ساعت ۲۲ شب باز است.\n\nسالن‌های مطالعه در طبقه دوم نیز با ظرفیت کامل در اختیار دانشجویان قرار دارد.\n\nبرای استفاده از خدمات امانت کتاب، کارت دانشجویی همراه داشته باشید.",
    contentText:
      "کتابخانه مرکزی دانشگاه در ایام آزمون‌های پایان ترم تا ساعت ۲۲ شب باز است. سالن‌های مطالعه در طبقه دوم نیز با ظرفیت کامل در اختیار دانشجویان قرار دارد. برای استفاده از خدمات امانت کتاب، کارت دانشجویی همراه داشته باشید.",
    contentFormat: "plain",
    image: "/images/news-call.svg",
    publisher: "روابط عمومی دانشگاه",
    status: "PUBLISHED",
    isFeatured: false,
    categoryId: "demo-cat-student",
    publishedAt: dt("2026-12-12T07:15:00.000Z"),
    createdAt: dt("2026-12-11T11:00:00.000Z"),
    updatedAt: dt("2026-12-12T07:15:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
    updatedById: "demo-admin",
    submittedAt: null,
    reviewedAt: null,
    reviewNote: null,
  },
  {
    id: "demo-news-4",
    title: "طرح دانشگاه سبز؛ نصب سامانه خورشیدی در پردیس مرکزی",
    slug: "demo-news-green-campus",
    excerpt:
      "فاز نخست سامانه خورشیدی پشت‌بامی برای تأمین بخشی از برق پردیس مرکزی دانشگاه به بهره‌برداری رسید.",
    content:
      "<p>فاز نخست طرح دانشگاه سبز با نصب پنل‌های خورشیدی روی پشت‌بام ساختمان مرکزی به بهره‌برداری رسید.</p>" +
      "<p>این سامانه در قالب پروژه‌های کارگاهی دانشجویان رشته برق و انرژی اجرا شده و ظرفیت تولید سالانه آن به‌تدریج افزایش می‌یابد.</p>",
    contentText:
      "فاز نخست طرح دانشگاه سبز با نصب پنل‌های خورشیدی روی پشت‌بام ساختمان مرکزی به بهره‌برداری رسید. این سامانه در قالب پروژه‌های کارگاهی دانشجویان رشته برق و انرژی اجرا شده و ظرفیت تولید سالانه آن به‌تدریج افزایش می‌یابد.",
    contentFormat: "html",
    image: "/images/news-factory.svg",
    publisher: "روابط عمومی دانشگاه",
    status: "PUBLISHED",
    isFeatured: false,
    categoryId: "demo-cat-events",
    publishedAt: dt("2026-12-08T10:00:00.000Z"),
    createdAt: dt("2026-12-07T09:00:00.000Z"),
    updatedAt: dt("2026-12-08T10:00:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
    updatedById: "demo-admin",
    submittedAt: null,
    reviewedAt: null,
    reviewNote: null,
  },
  {
    id: "demo-news-5",
    title: "اطلاعیه پذیرش دانشجویان جدید در نیمسال آینده",
    slug: "demo-news-admissions",
    excerpt:
      "زمان‌بندی ثبت‌نام پذیرفته‌شدگان جدید و مدارک لازم برای تشکیل پرونده آموزشی اعلام شد.",
    content:
      "<p>پذیرفته‌شدگان جدید می‌توانند با مراجعه به سامانه ثبت‌نام دانشگاه، مراحل تشکیل پرونده را تکمیل کنند.</p>" +
      "<p>همراه داشتن اصل مدارک تحصیلی و کارت ملی در روز ثبت‌نام حضوری الزامی است.</p>",
    contentText:
      "پذیرفته‌شدگان جدید می‌توانند با مراجعه به سامانه ثبت‌نام دانشگاه، مراحل تشکیل پرونده را تکمیل کنند. همراه داشتن اصل مدارک تحصیلی و کارت ملی در روز ثبت‌نام حضوری الزامی است.",
    contentFormat: "html",
    image: "/images/news-registration.svg",
    publisher: "روابط عمومی دانشگاه",
    status: "PUBLISHED",
    isFeatured: false,
    categoryId: "demo-cat-student",
    publishedAt: dt("2026-12-04T06:45:00.000Z"),
    createdAt: dt("2026-12-03T08:00:00.000Z"),
    updatedAt: dt("2026-12-04T06:45:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
    updatedById: "demo-admin",
    submittedAt: null,
    reviewedAt: null,
    reviewNote: null,
  },
  {
    id: "demo-news-6",
    title: "پیش‌نویس خبر مسابقات ورزشی کارکنان",
    slug: "demo-news-draft-sports",
    excerpt: "پیش‌نویس خبر مربوط به مسابقات ورزشی کارکنان دانشگاه.",
    content: "<p>این خبر هنوز منتشر نشده است.</p>",
    contentText: "این خبر هنوز منتشر نشده است.",
    contentFormat: "html",
    image: null,
    publisher: "روابط عمومی دانشگاه",
    status: "DRAFT",
    isFeatured: false,
    categoryId: "demo-cat-student",
    publishedAt: null,
    createdAt: dt("2026-12-21T08:00:00.000Z"),
    updatedAt: dt("2026-12-21T08:00:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
    updatedById: "demo-admin",
    submittedAt: null,
    reviewedAt: null,
    reviewNote: null,
  },
];

export const DEMO_ANNOUNCEMENTS: DemoAnnouncement[] = [
  {
    id: "demo-announcement-1",
    title: "برنامه زمانی آزمون‌های پایان ترم نیمسال جاری",
    slug: "demo-announcement-exam-schedule",
    summary:
      "جدول کامل تاریخ و ساعت برگزاری آزمون‌های پایان ترم در سامانه آموزشی منتشر شد.",
    content:
      "<p>برنامه زمانی آزمون‌های پایان ترم از طریق سامانه آموزشی در دسترس دانشجویان قرار گرفت.</p>" +
      "<ul><li>همراه داشتن کارت دانشجویی الزامی است.</li><li>حضور در جلسه آزمون پانزده دقیقه پیش از آغاز توصیه می‌شود.</li></ul>",
    contentText:
      "برنامه زمانی آزمون‌های پایان ترم از طریق سامانه آموزشی در دسترس دانشجویان قرار گرفت. همراه داشتن کارت دانشجویی الزامی است. حضور در جلسه آزمون پانزده دقیقه پیش از آغاز توصیه می‌شود.",
    contentFormat: "html",
    image: "/images/news-call.svg",
    priority: "urgent",
    isPinned: true,
    status: "PUBLISHED",
    publishedAt: dt("2026-12-18T07:00:00.000Z"),
    expiresAt: null,
    createdAt: dt("2026-12-17T09:00:00.000Z"),
    updatedAt: dt("2026-12-18T07:00:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
  },
  {
    id: "demo-announcement-2",
    title: "فراخوان ثبت‌نام کارگاه‌های مهارت‌افزایی زمستان",
    slug: "demo-announcement-workshop-registration",
    summary:
      "ثبت‌نام کارگاه‌های کوتاه‌مدت مهارتی برای دانشجویان و هنرجویان آغاز شده است.",
    content:
      "<p>کارگاه‌های مهارت‌افزایی زمستان در حوزه‌های فناوری اطلاعات، برق و کسب‌وکار برگزار می‌شود.</p>" +
      "<p>ظرفیت هر کارگاه محدود است و اولویت با ثبت‌نام‌کنندگان زودتر خواهد بود.</p>",
    contentText:
      "کارگاه‌های مهارت‌افزایی زمستان در حوزه‌های فناوری اطلاعات، برق و کسب‌وکار برگزار می‌شود. ظرفیت هر کارگاه محدود است و اولویت با ثبت‌نام‌کنندگان زودتر خواهد بود.",
    contentFormat: "html",
    image: "/images/news-registration.svg",
    priority: "important",
    isPinned: false,
    status: "PUBLISHED",
    publishedAt: dt("2026-12-10T08:00:00.000Z"),
    expiresAt: dt("2030-12-31T23:59:59.000Z"),
    createdAt: dt("2026-12-09T09:00:00.000Z"),
    updatedAt: dt("2026-12-10T08:00:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
  },
  {
    id: "demo-announcement-3",
    title: "تمدید ساعت کاری کتابخانه و سالن مطالعه",
    slug: "demo-announcement-library-hours",
    summary:
      "ساعت کاری کتابخانه مرکزی و سالن‌های مطالعه در ایام آزمون‌ها افزایش یافت.",
    content:
      "کتابخانه مرکزی در روزهای منتهی به آزمون‌های پایان ترم تا ساعت ۲۲ باز است.\n\nسالن مطالعه طبقه دوم نیز در همان بازه زمانی فعال است.",
    contentText:
      "کتابخانه مرکزی در روزهای منتهی به آزمون‌های پایان ترم تا ساعت ۲۲ باز است. سالن مطالعه طبقه دوم نیز در همان بازه زمانی فعال است.",
    contentFormat: "plain",
    image: "/images/news-safety.svg",
    priority: "normal",
    isPinned: false,
    status: "PUBLISHED",
    publishedAt: dt("2026-11-25T09:00:00.000Z"),
    expiresAt: null,
    createdAt: dt("2026-11-24T10:00:00.000Z"),
    updatedAt: dt("2026-11-25T09:00:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
  },
  {
    id: "demo-announcement-4",
    title: "فراخوان ثبت‌نام دوره پاییزه (منقضی‌شده)",
    slug: "demo-announcement-expired",
    summary: "این اطلاعیه منقضی شده است و نباید در سایت عمومی نمایش داده شود.",
    content: "<p>این اطلاعیه منقضی شده است.</p>",
    contentText: "این اطلاعیه منقضی شده است.",
    contentFormat: "html",
    image: null,
    priority: "normal",
    isPinned: false,
    status: "PUBLISHED",
    publishedAt: dt("2024-09-01T08:00:00.000Z"),
    expiresAt: dt("2024-10-01T08:00:00.000Z"),
    createdAt: dt("2024-08-30T08:00:00.000Z"),
    updatedAt: dt("2024-09-01T08:00:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
  },
];

export const DEMO_EVENTS: DemoEvent[] = [
  {
    id: "demo-event-1",
    title: "اردوی مهارت‌آموزی فناوری اطلاعات",
    slug: "demo-event-ict-camp",
    summary:
      "سه روز کارگاه عملی شبکه، امنیت و توسعه وب برای دانشجویان رشته‌های فناوری اطلاعات.",
    content:
      "<p>اردوی مهارت‌آموزی فناوری اطلاعات با تمرکز بر پروژه‌های عملی و کار تیمی برگزار می‌شود.</p>" +
      "<p>شرکت‌کنندگان گواهی حضور در کارگاه‌ها را دریافت می‌کنند.</p>",
    contentText:
      "اردوی مهارت‌آموزی فناوری اطلاعات با تمرکز بر پروژه‌های عملی و کار تیمی برگزار می‌شود. شرکت‌کنندگان گواهی حضور در کارگاه‌ها را دریافت می‌کنند.",
    contentFormat: "html",
    image: "/images/news-ict.svg",
    status: "PUBLISHED",
    startAt: dt("2026-11-15T08:00:00.000Z"),
    endAt: dt("2026-11-17T16:00:00.000Z"),
    location: "مشهد — پردیس دانشگاهی",
    publishedAt: dt("2026-11-01T08:00:00.000Z"),
    createdAt: dt("2026-10-31T09:00:00.000Z"),
    updatedAt: dt("2026-11-01T08:00:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
  },
  {
    id: "demo-event-2",
    title: "همایش کارآفرینی و اشتغال دانش‌آموختگان",
    slug: "demo-event-employment-forum",
    summary:
      "نشست سالانه با حضور کارفرمایان و دانش‌آموختگان دانشگاه ملی مهارت برای معرفی فرصت‌های شغلی.",
    content:
      "<p>همایش کارآفرینی و اشتغال دانش‌آموختگان با حضور نمایندگان صنعت و کسب‌وکارها برگزار می‌شود.</p>" +
      "<p>در حاشیه همایش، غرفه‌های معرفی فرصت‌های کارآموزی و اشتغال دایر است.</p>",
    contentText:
      "همایش کارآفرینی و اشتغال دانش‌آموختگان با حضور نمایندگان صنعت و کسب‌وکارها برگزار می‌شود. در حاشیه همایش، غرفه‌های معرفی فرصت‌های کارآموزی و اشتغال دایر است.",
    contentFormat: "html",
    image: "/images/news-forum.svg",
    status: "PUBLISHED",
    startAt: dt("2027-01-20T09:00:00.000Z"),
    endAt: dt("2027-01-20T15:00:00.000Z"),
    location: "تهران — دانشکده فنی",
    publishedAt: dt("2026-12-05T08:00:00.000Z"),
    createdAt: dt("2026-12-04T09:00:00.000Z"),
    updatedAt: dt("2026-12-05T08:00:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
  },
  {
    id: "demo-event-3",
    title: "کارگاه طراحی سامانه‌های خورشیدی",
    slug: "demo-event-solar-workshop",
    summary:
      "آموزش عملی نصب و نگهداری پنل‌های خورشیدی در کارگاه انرژی دانشگاه.",
    content:
      "<p>کارگاه طراحی و نصب سامانه‌های خورشیدی با تمرین روی تجهیزات کارگاهی برگزار می‌شود.</p>" +
      "<p>رعایت نکات ایمنی و همراه داشتن لباس کار الزامی است.</p>",
    contentText:
      "کارگاه طراحی و نصب سامانه‌های خورشیدی با تمرین روی تجهیزات کارگاهی برگزار می‌شود. رعایت نکات ایمنی و همراه داشتن لباس کار الزامی است.",
    contentFormat: "html",
    image: "/images/news-factory.svg",
    status: "PUBLISHED",
    startAt: dt("2027-02-10T08:30:00.000Z"),
    endAt: dt("2027-02-10T14:00:00.000Z"),
    location: "اصفهان — آموزشکده فنی",
    publishedAt: dt("2026-12-12T08:00:00.000Z"),
    createdAt: dt("2026-12-11T09:00:00.000Z"),
    updatedAt: dt("2026-12-12T08:00:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
  },
  {
    id: "demo-event-4",
    title: "پیش‌نویس رویداد نمایشی",
    slug: "demo-event-draft",
    summary: "این رویداد پیش‌نویس است و نباید در سایت عمومی نمایش داده شود.",
    content: "<p>پیش‌نویس رویداد.</p>",
    contentText: "پیش‌نویس رویداد.",
    contentFormat: "html",
    image: null,
    status: "DRAFT",
    startAt: dt("2027-03-01T08:00:00.000Z"),
    endAt: null,
    location: null,
    publishedAt: null,
    createdAt: dt("2026-12-21T09:00:00.000Z"),
    updatedAt: dt("2026-12-21T09:00:00.000Z"),
    deletedAt: null,
    authorId: "demo-admin",
  },
];

export const DEMO_AUDIT_LOGS: DemoAuditLog[] = [
  {
    id: "demo-log-1",
    action: "PUBLISH",
    entityType: "News",
    description: "تأیید و انتشار خبر «آغاز ثبت‌نام جشنواره مهارت‌آموزی دانشگاه ملی مهارت»",
    createdAt: dt("2026-12-20T08:05:00.000Z"),
    actor: { username: "demo" },
  },
  {
    id: "demo-log-2",
    action: "CREATE",
    entityType: "Announcement",
    description: "ایجاد اطلاعیه «برنامه زمانی آزمون‌های پایان ترم نیمسال جاری»",
    createdAt: dt("2026-12-18T07:05:00.000Z"),
    actor: { username: "demo" },
  },
  {
    id: "demo-log-3",
    action: "UPDATE",
    entityType: "Event",
    description: "ویرایش رویداد «کارگاه طراحی سامانه‌های خورشیدی»",
    createdAt: dt("2026-12-17T10:30:00.000Z"),
    actor: { username: "demo" },
  },
  {
    id: "demo-log-4",
    action: "CREATE",
    entityType: "News",
    description: "ایجاد خبر «برگزاری کارگاه تخصصی شبکه و امنیت اطلاعات»",
    createdAt: dt("2026-12-16T09:15:00.000Z"),
    actor: { username: "demo" },
  },
  {
    id: "demo-log-5",
    action: "SETTINGS_UPDATE",
    entityType: "SiteSettings",
    description: "ویرایش نمای سایت «دانشگاه ملی مهارت»",
    createdAt: dt("2026-12-15T12:00:00.000Z"),
    actor: { username: "demo" },
  },
  {
    id: "demo-log-6",
    action: "USER_UPDATE",
    entityType: "AdminUser",
    description: "ویرایش کاربر «demo»",
    createdAt: dt("2026-12-14T11:20:00.000Z"),
    actor: { username: "demo" },
  },
];

/** خبرهای عمومی و قابل نمایش در demo (منتشرشده، حذف‌نشده و با تاریخ انتشار گذشته) به ترتیب تازه‌ترین. */
export function getDemoPublicNews(now: Date = new Date()): DemoNews[] {
  return DEMO_NEWS.filter(
    (n) =>
      n.status === "PUBLISHED" &&
      !n.deletedAt &&
      n.publishedAt !== null &&
      n.publishedAt.getTime() <= now.getTime(),
  ).sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0));
}

/** اطلاعیه‌های عمومی demo؛ سنجاق‌شده‌ها اول و سپس تازه‌ترین، با اعمال انقضا. */
export function getDemoPublicAnnouncements(now: Date = new Date()): DemoAnnouncement[] {
  return DEMO_ANNOUNCEMENTS.filter((a) => isAnnouncementPublic(a, now)).sort(
    (a, b) =>
      Number(b.isPinned) - Number(a.isPinned) ||
      (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0),
  );
}

/** رویدادهای عمومی demo (منتشرشده، حذف‌نشده و با تاریخ انتشار گذشته) به ترتیب تاریخ شروع. */
export function getDemoPublicEvents(now: Date = new Date()): DemoEvent[] {
  return DEMO_EVENTS.filter(
    (e) =>
      e.status === "PUBLISHED" &&
      !e.deletedAt &&
      e.publishedAt !== null &&
      e.publishedAt.getTime() <= now.getTime(),
  ).sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
}

/** جست‌وجوی ساده و نرمال‌شده فارسی در فیلدهای متنی fixtureها (هم‌ارز regex سرویس‌های دیتابیسی). */
export function demoMatchesQuery(query: string, fields: Array<string | null | undefined>): boolean {
  const q = normalizePersian(query).trim().toLowerCase();
  if (!q) return true;
  return fields.some((field) => field && normalizePersian(field).toLowerCase().includes(q));
}
