import { describe, expect, it } from "vitest";
import {
  ASSIGNABLE_PERMISSIONS,
  PERMISSIONS,
  canCreateContent,
  canDeleteContent,
  canEditContent,
  canManageUsers,
  canPublishContent,
  canReviewContent,
  canViewAuditLogs,
  getEffectivePermissions,
  hasPermission,
  type ContentSection,
  type Permission,
  type PermissionActor,
  type Role,
} from "@/lib/auth/permissions";
import {
  canTransitionNewsStatus,
  isReviewDecision,
  nextStatusForReview,
} from "@/lib/news/workflow";

const SECTIONS: ContentSection[] = ["NEWS", "ANNOUNCEMENTS", "EVENTS"];
const OTHER = { authorId: "other-author" };
const OWN = { authorId: "me" };

function actor(role: Role, permissions: Permission[] = [], id = "me"): PermissionActor {
  return { id, role, permissions };
}

const ALL_ADMIN_PERMS = ASSIGNABLE_PERMISSIONS.filter((p) => p !== "MANAGE_USERS" && p !== "VIEW_AUDIT_LOGS");

describe("ماتریس مجوزها — ویرایش/حذف محتوای دیگران", () => {
  it.each(SECTIONS)("فقط SUPER_ADMIN می‌تواند محتوای دیگران را در بخش %s ویرایش یا حذف کند", (section) => {
    const superAdmin = actor("SUPER_ADMIN");
    expect(canEditContent(superAdmin, section, OTHER)).toBe(true);
    expect(canDeleteContent(superAdmin, section, OTHER)).toBe(true);

    const adminAll = actor("ADMIN", ALL_ADMIN_PERMS);
    expect(canEditContent(adminAll, section, OTHER)).toBe(false);
    expect(canDeleteContent(adminAll, section, OTHER)).toBe(false);

    const editor = actor("EDITOR");
    expect(canEditContent(editor, section, OTHER)).toBe(false);
    expect(canDeleteContent(editor, section, OTHER)).toBe(false);

    const author = actor("AUTHOR");
    expect(canEditContent(author, section, OTHER)).toBe(false);
    expect(canDeleteContent(author, section, OTHER)).toBe(false);
  });

  it("ADMIN با MANAGE_NEWS محتوای خودش را مدیریت می‌کند اما محتوای دیگران را نه", () => {
    const admin = actor("ADMIN", ["MANAGE_NEWS"]);
    expect(canEditContent(admin, "NEWS", OWN)).toBe(true);
    expect(canDeleteContent(admin, "NEWS", OWN)).toBe(true);
    expect(canEditContent(admin, "NEWS", OTHER)).toBe(false);
    expect(canDeleteContent(admin, "NEWS", OTHER)).toBe(false);
  });

  it("ADMIN بدون مجوز بخش حتی محتوای خودش را ویرایش نمی‌کند", () => {
    const admin = actor("ADMIN", ["MANAGE_EVENTS"]);
    expect(canEditContent(admin, "NEWS", OWN)).toBe(false);
    expect(canEditContent(admin, "EVENTS", OWN)).toBe(true);
  });

  it("EDITOR فقط بررسی می‌کند و متن محتوای دیگران را تغییر نمی‌دهد", () => {
    const editor = actor("EDITOR");
    for (const section of SECTIONS) {
      expect(canReviewContent(editor, section)).toBe(true);
      expect(canCreateContent(editor, section)).toBe(false);
      expect(canEditContent(editor, section, OTHER)).toBe(false);
      expect(canEditContent(editor, section, OWN)).toBe(false);
      expect(canDeleteContent(editor, section, OWN)).toBe(false);
    }
  });

  it("AUTHOR فقط محتوای خودش را مدیریت می‌کند و حق انتشار مستقیم یا بررسی ندارد", () => {
    const author = actor("AUTHOR");
    for (const section of SECTIONS) {
      expect(canCreateContent(author, section)).toBe(true);
      expect(canEditContent(author, section, OWN)).toBe(true);
      expect(canDeleteContent(author, section, OWN)).toBe(true);
      expect(canEditContent(author, section, OTHER)).toBe(false);
      expect(canDeleteContent(author, section, OTHER)).toBe(false);
      expect(canPublishContent(author, section)).toBe(false);
      expect(canReviewContent(author, section)).toBe(false);
    }
  });

  it("بررسی و انتشار: SUPER_ADMIN و EDITOR و ADMIN با مجوز همان بخش", () => {
    const admin = actor("ADMIN", ["MANAGE_NEWS"]);
    expect(canReviewContent(admin, "NEWS")).toBe(true);
    expect(canPublishContent(admin, "NEWS")).toBe(true);
    expect(canReviewContent(admin, "EVENTS")).toBe(false);
    expect(canPublishContent(admin, "EVENTS")).toBe(false);
    expect(canCreateContent(admin, "NEWS")).toBe(true);
    expect(canCreateContent(admin, "EVENTS")).toBe(false);
  });
});

describe("مجوزهای سیستمی و واگذاری", () => {
  it("MANAGE_APPEARANCE هرگز به ADMIN واگذار یا برای او مؤثر نمی‌شود", () => {
    expect(ASSIGNABLE_PERMISSIONS).not.toContain("MANAGE_APPEARANCE");
    const admin = actor("ADMIN", ["MANAGE_APPEARANCE"]);
    expect(hasPermission(admin, "MANAGE_APPEARANCE")).toBe(false);
    expect(getEffectivePermissions("ADMIN", ["MANAGE_APPEARANCE", "MANAGE_NEWS"])).not.toContain("MANAGE_APPEARANCE");
    expect(hasPermission(actor("SUPER_ADMIN"), "MANAGE_APPEARANCE")).toBe(true);
  });

  it("SUPER_ADMIN همه مجوزها را دارد و EDITOR/AUTHOR مجوز بخشی ندارند", () => {
    expect(getEffectivePermissions("SUPER_ADMIN")).toEqual([...PERMISSIONS]);
    expect(getEffectivePermissions("EDITOR")).toEqual([]);
    expect(getEffectivePermissions("AUTHOR")).toEqual([]);
    for (const p of PERMISSIONS) expect(hasPermission(actor("SUPER_ADMIN"), p)).toBe(true);
    expect(hasPermission(actor("EDITOR"), "MANAGE_NEWS")).toBe(false);
    expect(hasPermission(actor("AUTHOR"), "MANAGE_NEWS")).toBe(false);
  });

  it("مدیریت کاربران و مشاهده AuditLog بر اساس مجوز واگذارشده", () => {
    expect(canManageUsers(actor("SUPER_ADMIN"))).toBe(true);
    expect(canManageUsers(actor("ADMIN", ["MANAGE_USERS"]))).toBe(true);
    expect(canManageUsers(actor("ADMIN"))).toBe(false);
    expect(canManageUsers(actor("EDITOR"))).toBe(false);
    expect(canViewAuditLogs(actor("ADMIN", ["VIEW_AUDIT_LOGS"]))).toBe(true);
    expect(canViewAuditLogs(actor("AUTHOR"))).toBe(false);
  });
});

describe("جریان کاری خبر", () => {
  it("انتقال‌های مجاز و غیرمجاز", () => {
    expect(canTransitionNewsStatus("DRAFT", "PENDING_REVIEW")).toBe(true);
    expect(canTransitionNewsStatus("PENDING_REVIEW", "PUBLISHED")).toBe(true);
    expect(canTransitionNewsStatus("PENDING_REVIEW", "REJECTED")).toBe(true);
    expect(canTransitionNewsStatus("REJECTED", "PENDING_REVIEW")).toBe(true);
    expect(canTransitionNewsStatus("DRAFT", "REJECTED")).toBe(false);
    expect(canTransitionNewsStatus("PUBLISHED", "PENDING_REVIEW")).toBe(false);
  });

  it("نتیجه بررسی", () => {
    expect(nextStatusForReview("APPROVE")).toBe("PUBLISHED");
    expect(nextStatusForReview("REJECT")).toBe("REJECTED");
    expect(nextStatusForReview("REQUEST_CHANGES")).toBe("DRAFT");
    expect(isReviewDecision("APPROVE")).toBe(true);
    expect(isReviewDecision("PUBLISHED")).toBe(false);
    expect(isReviewDecision(null)).toBe(false);
  });
});
