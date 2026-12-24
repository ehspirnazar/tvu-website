import {
  Bell,
  CalendarDays,
  FileText,
  GraduationCap,
  History,
  Images,
  LayoutDashboard,
  Link2,
  Megaphone,
  Paintbrush,
  Settings,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; placeholder?: boolean };
export type NavGroup = { title: string; items: NavItem[] };

/**
 * ناوبری پنل مدیریت. آیتم‌های `placeholder` ماژول‌های آینده هستند؛ صفحه‌شان فعلاً
 * نشانه «به‌زودی» نشان می‌دهد و هیچ داده واقعی یا عملیاتی ندارد.
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    title: "محتوا",
    items: [
      { href: "/admin/dashboard", label: "داشبورد", icon: LayoutDashboard },
      { href: "/admin/news", label: "مدیریت اخبار", icon: FileText },
      { href: "/admin/announcements", label: "اطلاعیه‌ها", icon: Megaphone, placeholder: true },
      { href: "/admin/events", label: "رویدادها", icon: CalendarDays, placeholder: true },
    ],
  },
  {
    title: "سازمان‌دهی",
    items: [
      { href: "/admin/categories", label: "دسته‌های آموزشی", icon: GraduationCap, placeholder: true },
      { href: "/admin/quick-links", label: "لینک‌های سریع", icon: Link2, placeholder: true },
      { href: "/admin/media", label: "کتابخانه رسانه", icon: Images, placeholder: true },
    ],
  },
  {
    title: "سامانه",
    items: [
      { href: "/admin/appearance", label: "نمای سایت", icon: Paintbrush, placeholder: true },
      { href: "/admin/users", label: "کاربران و نقش‌ها", icon: Users, placeholder: true },
      { href: "/admin/notifications", label: "اعلان‌ها", icon: Bell, placeholder: true },
      { href: "/admin/settings", label: "تنظیمات", icon: Settings, placeholder: true },
    ],
  },
  {
    title: "حساب و گزارش",
    items: [
      { href: "/admin/logs", label: "گزارش فعالیت‌ها", icon: History },
      { href: "/admin/profile", label: "پروفایل من", icon: UserCog },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/** برچسب مسیر فعلی برای مسیر‌نما (breadcrumbs) بر اساس آیتم‌های ناوبری. */
export function breadcrumbLabel(pathname: string): string {
  for (const item of ALL_NAV_ITEMS) {
    if (pathname === item.href || pathname.startsWith(item.href + "/")) return item.label;
  }
  return "بخش";
}