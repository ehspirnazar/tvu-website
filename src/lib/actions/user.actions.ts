"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { AdminUser } from "@/models";
import { assertAdmin, PasswordChangeRequiredError, UnauthorizedError } from "@/lib/auth/session";
import { ROLE_LABELS, canManageUsers, getEffectivePermissions, type Permission, type Role } from "@/lib/auth/permissions";
import { createUserSchema, updateUserSchema } from "@/lib/validations/user";
import { type ActionResult, zodFieldErrors } from "@/lib/validations/common";
import { MutationNotAppliedError, runAuditedWrite } from "@/lib/audit";
import { hashPassword } from "@/lib/auth/password";
import { getClientIp } from "@/lib/utils/ip";
import { isObjectId } from "@/lib/utils/object-id";
import { isDuplicateKeyError } from "@/lib/db/errors";
import { isDemoMode } from "@/lib/env";
import { DemoReadOnlyError, demoReadOnlyResult } from "@/lib/demo/guard";

const ERR_UNIQUE: Record<string, string> = {
  username: "این نام کاربری قبلاً استفاده شده است.",
  email: "این ایمیل برای حساب دیگری ثبت شده است.",
};
const DENY = "شما اجازه مدیریت کاربران را ندارید.";
const PROTECTED_SUPER = "حساب مدیر ارشد یگانه است و از این ماژول قابل تغییر یا غیرفعال‌سازی نیست.";
const PROTECTED_SELF = "برای مدیریت حساب خود به صفحه «پروفایل من» بروید.";

async function guard<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  if (isDemoMode()) return demoReadOnlyResult();
  try {
    return await fn();
  } catch (e) {
    if (e instanceof DemoReadOnlyError) return demoReadOnlyResult();
    if (e instanceof UnauthorizedError) return { ok: false, message: "نشست شما منقضی شده است. دوباره وارد شوید." };
    if (e instanceof PasswordChangeRequiredError) return { ok: false, message: "ابتدا باید رمز عبور را تغییر دهید؛ به صفحه «پروفایل من» بروید." };
    if (e instanceof MutationNotAppliedError) return { ok: false, message: e.message };
    if (isDuplicateKeyError(e)) return { ok: false, fieldErrors: ERR_UNIQUE };
    console.error("[user.action]", e);
    return { ok: false, message: "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کنید." };
  }
}

function clean(input: unknown) {
  const raw = (input ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof raw[k] === "string" ? raw[k].trim() : raw[k]);
  return {
    username: str("username"),
    email: str("email"),
    password: str("password"),
    role: raw.role,
    permissions: raw.permissions,
    isActive: raw.isActive,
    newPassword: str("newPassword"),
  };
}

export async function createUserAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!canManageUsers(admin)) return { ok: false, message: DENY };
    const parsed = createUserSchema.safeParse(clean(input));
    if (!parsed.success) return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    const data = parsed.data;
    await connectDB();
    const ip = getClientIp(await headers());

    const username = data.username.toLowerCase();
    const [usernameTaken, emailTaken] = await Promise.all([AdminUser.exists({ username }), AdminUser.exists({ email: data.email })]);
    if (usernameTaken || emailTaken) {
      const fieldErrors: Record<string, string> = usernameTaken ? { username: ERR_UNIQUE.username } : { email: ERR_UNIQUE.email };
      return { ok: false, fieldErrors };
    }

    const passwordHash = await hashPassword(data.password);
    // مجوز فقط برای نقش «مدیر» معنادار است؛ بقیه نقش‌ها بدون مجوز واگذارشده‌اند.
    const permissions = getEffectivePermissions(data.role, data.permissions);
    const after = { username, email: data.email, role: data.role, permissions, isActive: data.isActive, mustChangePassword: true };

    const outcome = await runAuditedWrite({
      actorId: admin.id,
      action: "CREATE",
      entityType: "AdminUser",
      description: `ایجاد کاربر «${username}» با نقش ${ROLE_LABELS[data.role]}`,
      after,
      ipAddress: ip,
      mutate: async ({ auditId, entityId }) => {
        const created = await AdminUser.create({
          _id: entityId,
          username,
          email: data.email,
          passwordHash,
          role: data.role,
          permissions,
          isActive: data.isActive,
          mustChangePassword: true,
          tokenVersion: 0,
          lastAuditId: auditId,
          appliedAuditIds: [auditId],
        });
        return created;
      },
    });
    revalidatePath("/admin/users");
    return { ok: true, data: { id: outcome.data._id.toString() }, message: "کاربر با موفقیت ایجاد شد." };
  });
}

export async function updateUserAction(id: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async () => {
    const admin = await assertAdmin();
    if (!canManageUsers(admin)) return { ok: false, message: DENY };
    if (!isObjectId(id)) return { ok: false, message: "شناسه کاربر نامعتبر است." };
    const parsed = updateUserSchema.safeParse(clean(input));
    if (!parsed.success) return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    const data = parsed.data;
    await connectDB();
    const ip = getClientIp(await headers());

    const target = await AdminUser.findById(id)
      .select("username email role permissions isActive")
      .lean<{ _id: Types.ObjectId; username: string; email: string; role: Role; permissions?: Permission[]; isActive: boolean } | null>();
    if (!target) return { ok: false, message: "کاربر مورد نظر وجود ندارد." };
    if (target.role === "SUPER_ADMIN") return { ok: false, message: PROTECTED_SUPER };
    if (target._id.toString() === admin.id) return { ok: false, message: PROTECTED_SELF };

    const username = data.username.toLowerCase();
    const [usernameOwner, emailOwner] = await Promise.all([
      AdminUser.findOne({ username, _id: { $ne: target._id } }).select("_id").lean<{ _id: unknown } | null>(),
      AdminUser.findOne({ email: data.email, _id: { $ne: target._id } }).select("_id").lean<{ _id: unknown } | null>(),
    ]);
    if (usernameOwner || emailOwner) {
      const fieldErrors: Record<string, string> = usernameOwner ? { username: ERR_UNIQUE.username } : { email: ERR_UNIQUE.email };
      return { ok: false, fieldErrors };
    }

    const permissions = getEffectivePermissions(data.role, data.permissions);
    const passwordChanged = data.newPassword.length > 0;
    const newHash = passwordChanged ? await hashPassword(data.newPassword) : null;

    const beforePermissions = target.permissions ?? [];
    const permsSame = beforePermissions.length === permissions.length && beforePermissions.every((p) => permissions.includes(p));
    if (!passwordChanged && permsSame
      && target.username === username && target.email === data.email && target.role === data.role && target.isActive === data.isActive) {
      return { ok: true, message: "تغییری برای ذخیره وجود نداشت." };
    }

    // توجه: کلید passwordChanged توسط sanitize حذف می‌شود؛ انجام یا عدم انجام بازنشانی رمز در شرح لاگ ثبت می‌شود.
    const before = { username: target.username, email: target.email, role: target.role, permissions: beforePermissions, isActive: target.isActive };
    const after = { username, email: data.email, role: data.role, permissions, isActive: data.isActive };

    await runAuditedWrite({
      actorId: admin.id,
      action: "UPDATE",
      entityType: "AdminUser",
      entityId: id,
      description: passwordChanged ? `ویرایش کاربر «${target.username}» و بازنشانی رمز عبور` : `ویرایش کاربر «${target.username}»`,
      before,
      after,
      ipAddress: ip,
      mutate: async ({ auditId }) => {
        const update: Record<string, unknown> = {
          $set: {
            username,
            email: data.email,
            role: data.role,
            permissions,
            isActive: data.isActive,
            lastAuditId: auditId,
            // بازنشانی رمز: همه نشست‌های کاربر باطل (tokenVersion) و تغییر رمز برایش الزام می‌شود.
            ...(newHash ? { passwordHash: newHash, mustChangePassword: true } : {}),
          },
          $push: { appliedAuditIds: auditId },
        };
        if (newHash) update.$inc = { tokenVersion: 1 };
        const updated = await AdminUser.findByIdAndUpdate(id, update, { returnDocument: "after", runValidators: true }).lean();
        if (!updated) throw new MutationNotAppliedError();
        return updated;
      },
    });
    revalidatePath("/admin/users");
    return {
      ok: true,
      data: { id },
      message: passwordChanged
        ? "اطلاعات کاربر ذخیره شد؛ رمز بازنشانی شد و همه نشست‌های کاربر باطل شد (تغییر رمز برایش الزام است)."
        : "اطلاعات کاربر ذخیره شد.",
    };
  });
}
