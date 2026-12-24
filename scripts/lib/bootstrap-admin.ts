import { Types } from "mongoose";
import { AdminUser } from "../../src/models";
import { hashPassword } from "../../src/lib/auth/password-core";
import { passwordRule } from "../../src/lib/validations/common";
import { emailRule, usernameRule } from "../../src/lib/validations/profile";
import { beginScriptAudit, commitScriptAudit, failScriptAudit } from "./audit";
import { askHidden, askVisible } from "./prompt";

export type PrimarySuperAdmin = {
  id: string;
  username: string;
  email: string;
  created: boolean;
  mustChangePassword: boolean;
  source: "existing" | "env" | "interactive";
};

type LeanAdmin = { _id: Types.ObjectId; username: string; email: string; isActive: boolean; mustChangePassword?: boolean };

function envCredentials(): { username: string; email: string; password: string } | null {
  const username = (process.env.SUPER_ADMIN_USERNAME ?? process.env.ADMIN_USERNAME ?? "").trim().toLowerCase();
  const email = (process.env.SUPER_ADMIN_EMAIL ?? process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD ?? "";
  if (!username || !email || !password) return null;
  const ok = usernameRule.safeParse(username).success && emailRule.safeParse(email).success && passwordRule.safeParse(password).success;
  return ok ? { username, email, password } : null;
}

async function promptCredentials(): Promise<{ username: string; email: string; password: string }> {
  for (;;) {
    const username = (await askVisible("Super admin username: ")).trim().toLowerCase();
    const email = (await askVisible("Super admin email: ")).trim().toLowerCase();
    const password = await askHidden("Super admin password (at least 10 characters, including a letter and a number): ");
    const confirm = await askHidden("Confirm password: ");

    const errors: string[] = [];
    const u = usernameRule.safeParse(username);
    if (!u.success) errors.push("Username must be 3-32 characters and contain only English letters, digits, and _ . -");
    const e = emailRule.safeParse(email);
    if (!e.success) errors.push("Email address is invalid.");
    const p = passwordRule.safeParse(password);
    if (!p.success) errors.push("Password must be 10-128 characters and include at least one letter and one number.");
    if (password !== confirm) errors.push("Passwords do not match.");

    if (errors.length === 0) return { username, email, password };
    console.error(`✖ ${errors.join(" | ")}`);
  }
}

/**
 * تضمین وجود دقیقاً یک مدیر ارشد اولیه (SUPER_ADMIN).
 * - اگر از قبل وجود داشته باشد، دست‌نخورده می‌ماند (و در صورت غیرفعال‌بودن، فعال می‌شود).
 * - در غیر این صورت از متغیرهای محیطی SUPER_ADMIN_* یا ADMIN_* استفاده می‌کند؛
 *   اگر معتبر نبودند و ترمینال تعاملی باشد، اطلاعات را می‌پرسد.
 */
export async function ensurePrimarySuperAdmin(options: { interactive: boolean }): Promise<PrimarySuperAdmin> {
  const existingCount = await AdminUser.countDocuments({ role: "SUPER_ADMIN" });
  if (existingCount > 1) {
    throw new Error("More than one SUPER_ADMIN account exists; this violates the single primary super admin rule.");
  }

  const existing = await AdminUser.findOne({ role: "SUPER_ADMIN" })
    .select("username email isActive mustChangePassword")
    .lean<LeanAdmin | null>();
  if (existing) {
    if (!existing.isActive) {
      const audit = await beginScriptAudit({
        actorId: existing._id,
        action: "USER_ENABLE",
        entityType: "AdminUser",
        entityId: existing._id,
        description: "فعال‌سازی مجدد مدیر ارشد اولیه",
        after: { username: existing.username, isActive: true },
      });
      try {
        await AdminUser.updateOne(
          { _id: existing._id },
          {
            $set: { isActive: true, disabledAt: null, lastAuditId: audit.auditId },
            $push: { appliedAuditIds: audit.auditId },
          },
        );
        await commitScriptAudit(audit.auditId);
      } catch (err) {
        await failScriptAudit(audit.auditId, err);
        throw err;
      }
    }
    return {
      id: existing._id.toString(),
      username: existing.username,
      email: existing.email,
      created: false,
      mustChangePassword: !!existing.mustChangePassword,
      source: "existing",
    };
  }

  let creds = envCredentials();
  let source: "env" | "interactive" = "env";
  if (!creds) {
    if (!options.interactive || !process.stdin.isTTY) {
      throw new Error(
        "No SUPER_ADMIN account was found and SUPER_ADMIN_USERNAME / SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD (or ADMIN_*) are not valid. " +
          "Run npm run setup in an interactive terminal to create it interactively, or set these variables in .env.local.",
      );
    }
    console.log("• No super admin account found; enter its details (the password will not be displayed).");
    creds = await promptCredentials();
    source = "interactive";
  }

  const conflict = await AdminUser.findOne({ $or: [{ username: creds.username }, { email: creds.email }] })
    .select("_id")
    .lean<{ _id: Types.ObjectId } | null>();
  if (conflict) {
    throw new Error("The selected username or email is already registered to another account; choose different values.");
  }

  const userId = new Types.ObjectId();
  const passwordHash = await hashPassword(creds.password);
  const mustChangePassword = source === "interactive";
  const audit = await beginScriptAudit({
    actorId: userId,
    action: "CREATE",
    entityType: "AdminUser",
    entityId: userId,
    description: "ساخت حساب مدیر ارشد اولیه",
    after: { username: creds.username, email: creds.email, role: "SUPER_ADMIN" },
  });

  try {
    await AdminUser.create({
      _id: userId,
      username: creds.username,
      email: creds.email,
      passwordHash,
      role: "SUPER_ADMIN",
      permissions: [],
      isActive: true,
      mustChangePassword,
      tokenVersion: 0,
      lastAuditId: audit.auditId,
      appliedAuditIds: [audit.auditId],
    });
    await commitScriptAudit(audit.auditId);
  } catch (err) {
    await failScriptAudit(audit.auditId, err);
    throw err;
  }

  return {
    id: userId.toString(),
    username: creds.username,
    email: creds.email,
    created: true,
    mustChangePassword,
    source,
  };
}
