/**
 * لینک‌های سامانه‌ها.
 * توجه: نشانی‌های زیردامنه (samyad، hamyar، bustan، reg) از منابع ثانویه جمع‌آوری شده‌اند
 * و سایت اصلی tvu.ac.ir هنگام بررسی فهرست رسمی آن‌ها را در دسترس نگذاشت.
 * پیش از انتشار عمومی، آن‌ها را با روابط عمومی دانشگاه تطبیق دهید.
 */
export type ServiceLink = {
  id: string;
  title: string;
  description: string;
  href: string;
  host: string;
  icon: "video" | "graduation" | "layout" | "users" | "clipboard" | "building";
};

export const SITE = {
  name: "دانشگاه ملی مهارت",
  nameEn: "National University of Skills",
  officialUrl: "https://tvu.ac.ir",
} as const;

export const SERVICES: ServiceLink[] = [
  {
    id: "samyad",
    title: "سمیاد — کلاس‌های مجازی",
    description: "ورود به کلاس‌های آنلاین و آفلاین دانشگاه و دسترسی به محتوای درس‌ها.",
    href: "https://samyad.tvu.ac.ir",
    host: "samyad.tvu.ac.ir",
    icon: "video",
  },
  {
    id: "hamyar",
    title: "همیار — کلاس مجازی",
    description: "برگزاری و شرکت در جلسه‌های آموزشی مجازی با هماهنگی مدرس.",
    href: "https://hamyar.tvu.ac.ir",
    host: "hamyar.tvu.ac.ir",
    icon: "users",
  },
  {
    id: "bustan",
    title: "بوستان — خدمات دانشجویی",
    description: "سامانه یکپارچه خدمات آموزشی، پژوهشی، فرهنگی و دانشجویی.",
    href: "https://bustan.tvu.ac.ir",
    host: "bustan.tvu.ac.ir",
    icon: "layout",
  },
  {
    id: "nad",
    title: "نظام آموزشی ناد",
    description: "انتخاب واحد، حذف و اضافه، کارنامه و پرداخت شهریه.",
    href: "https://reg.tvu.ac.ir",
    host: "reg.tvu.ac.ir",
    icon: "graduation",
  },
  {
    id: "admission",
    title: "پذیرش و ثبت‌نام",
    description: "اطلاعیه‌ها و ثبت‌نام آزمون‌ها و پذیرش در سامانه سازمان سنجش آموزش کشور.",
    href: "https://www.sanjesh.org",
    host: "sanjesh.org",
    icon: "clipboard",
  },
  {
    id: "main",
    title: "وب‌سایت رسمی دانشگاه",
    description: "فهرست رسمی دانشکده‌ها و آموزشکده‌ها، رشته‌های تحصیلی، مجوزها و ارتباط با واحدها.",
    href: "https://tvu.ac.ir",
    host: "tvu.ac.ir",
    icon: "building",
  },
];

export const NAV_LINKS = [
  { href: "/", label: "خانه" },
  { href: "/news", label: "اخبار و اطلاعیه‌ها" },
  { href: "/announcements", label: "اطلاعیه‌ها" },
  { href: "/events", label: "رویدادها" },
  { href: "/#fields", label: "حوزه‌ها" },
  { href: "/#services", label: "سامانه‌ها" },
] as const;
