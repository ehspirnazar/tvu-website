/**
 * نقش‌ها و مجوزهای نسخه ۲.
 *
 * قواعد کلیدی:
 * - SUPER_ADMIN همه‌کاره و یگانه است (تک‌بودن در سطح ایندکس یکتای جزئی تضمین می‌شود).
 * - ADMIN فقط مجوزهای واگذارشده را دارد؛ MANAGE_APPEARANCE هرگز به ADMIN واگذار نمی‌شود.
 * - EDITOR فقط بررسی/تأیید/رد محتوا را انجام می‌دهد و حق تغییر متن محتوای دیگران را ندارد.
 * - AUTHOR فقط محتوای متعلق به خودش را مدیریت می‌کند.
 * - ویرایش/حذف محتوای دیگران در هر بخش فقط برای SUPER_ADMIN مجاز است.
 */

export const ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR", "AUTHOR"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "MANAGE_USERS",
  "MANAGE_NEWS",
  "MANAGE_ANNOUNCEMENTS",
  "MANAGE_EVENTS",
  "MANAGE_MEDIA",
  "MANAGE_CATEGORIES",
  "MANAGE_QUICK_LINKS",
  "MANAGE_EDUCATION",
  "MANAGE_NOTIFICATIONS",
  "VIEW_AUDIT_LOGS",
  "MANAGE_SETTINGS",
  "MANAGE_APPEARANCE",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** مجوزهایی که مدیر ارشد می‌تواند به نقش ADMIN واگذار کند. */
export const ASSIGNABLE_PERMISSIONS = PERMISSIONS.filter(
  (p): p is Exclude<Permission, "MANAGE_APPEARANCE"> => p !== "MANAGE_APPEARANCE",
);

export type ContentSection = "NEWS" | "ANNOUNCEMENTS" | "EVENTS";

export const SECTION_PERMISSION: Record<ContentSection, Permission> = {
  NEWS: "MANAGE_NEWS",
  ANNOUNCEMENTS: "MANAGE_ANNOUNCEMENTS",
  EVENTS: "MANAGE_EVENTS",
};

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "مدیر ارشد",
  ADMIN: "مدیر",
  EDITOR: "ویرایشگر / بررسی‌کننده",
  AUTHOR: "نویسنده",
};

/** برچسب فارسی مجوزها (فقط برای نمایش؛ هیچ اثری بر منطق مجوزها ندارد). */
export const PERMISSION_LABELS: Record<Permission, string> = {
  MANAGE_USERS: "مدیریت کاربران",
  MANAGE_NEWS: "مدیریت اخبار",
  MANAGE_ANNOUNCEMENTS: "مدیریت اطلاعیه‌ها",
  MANAGE_EVENTS: "مدیریت رویدادها",
  MANAGE_MEDIA: "مدیریت رسانه",
  MANAGE_CATEGORIES: "مدیریت دسته‌ها",
  MANAGE_QUICK_LINKS: "مدیریت لینک‌های سریع",
  MANAGE_EDUCATION: "مدیریت حوزه آموزشی",
  MANAGE_NOTIFICATIONS: "مدیریت اعلان‌ها",
  VIEW_AUDIT_LOGS: "مشاهده گزارش فعالیت‌ها",
  MANAGE_SETTINGS: "مدیریت تنظیمات",
  MANAGE_APPEARANCE: "مدیریت نمای سایت",
};

export type PermissionActor = {
  id: string;
  role: Role;
  permissions?: readonly Permission[];
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function isPermission(value: unknown): value is Permission {
  return typeof value === "string" && (PERMISSIONS as readonly string[]).includes(value);
}

export function isSuperAdmin(actor: Pick<PermissionActor, "role">): boolean {
  return actor.role === "SUPER_ADMIN";
}

/** مجوزهای مؤثر یک کاربر (SUPER_ADMIN همه؛ ADMIN فقط واگذارشده‌ها؛ EDITOR/AUTHOR بدون مجوز بخشی). */
export function getEffectivePermissions(role: Role, granted: readonly Permission[] = []): Permission[] {
  if (role === "SUPER_ADMIN") return [...PERMISSIONS];
  if (role === "ADMIN") {
    return ASSIGNABLE_PERMISSIONS.filter((p) => granted.includes(p));
  }
  return [];
}

export function hasPermission(actor: PermissionActor, permission: Permission): boolean {
  if (actor.role === "SUPER_ADMIN") return true;
  if (permission === "MANAGE_APPEARANCE") return false;
  if (actor.role !== "ADMIN") return false;
  return !!actor.permissions?.includes(permission);
}

/** آیا کاربر می‌تواند محتوای جدید در این بخش بسازد؟ (EDITOR فقط بررسی می‌کند، نه تولید محتوا.) */
export function canCreateContent(actor: PermissionActor, section: ContentSection): boolean {
  if (actor.role === "SUPER_ADMIN" || actor.role === "AUTHOR") return true;
  if (actor.role === "ADMIN") return hasPermission(actor, SECTION_PERMISSION[section]);
  return false;
}

/** ویرایش یا حذف محتوای دیگران فقط برای SUPER_ADMIN؛ بقیه فقط محتوای خودشان را مدیریت می‌کنند. */
export function canEditContent(
  actor: PermissionActor,
  section: ContentSection,
  content: { authorId: string },
): boolean {
  if (actor.role === "SUPER_ADMIN") return true;
  if (content.authorId !== actor.id) return false;
  if (actor.role === "AUTHOR") return true;
  if (actor.role === "ADMIN") return hasPermission(actor, SECTION_PERMISSION[section]);
  return false;
}

/** حذف هم دقیقاً تابع همان قاعده مالکیت است؛ مجوز مدیریت بخش اجازه حذف محتوای دیگران را نمی‌دهد. */
export function canDeleteContent(
  actor: PermissionActor,
  section: ContentSection,
  content: { authorId: string },
): boolean {
  return canEditContent(actor, section, content);
}

/** بررسی، تأیید، رد و درخواست اصلاح: EDITOR، SUPER_ADMIN، یا ADMIN با مجوز همان بخش. */
export function canReviewContent(actor: PermissionActor, section: ContentSection): boolean {
  if (actor.role === "SUPER_ADMIN" || actor.role === "EDITOR") return true;
  if (actor.role === "ADMIN") return hasPermission(actor, SECTION_PERMISSION[section]);
  return false;
}

/** انتشار مستقیم محتوا: AUTHOR مجاز نیست. */
export function canPublishContent(actor: PermissionActor, section: ContentSection): boolean {
  return canReviewContent(actor, section);
}

export function canManageUsers(actor: PermissionActor): boolean {
  return isSuperAdmin(actor) || (actor.role === "ADMIN" && hasPermission(actor, "MANAGE_USERS"));
}

export function canViewAuditLogs(actor: PermissionActor): boolean {
  return isSuperAdmin(actor) || (actor.role === "ADMIN" && hasPermission(actor, "VIEW_AUDIT_LOGS"));
}
