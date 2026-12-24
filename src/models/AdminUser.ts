import { Schema, model, models, type Model, type Types } from "mongoose";
import { PERMISSIONS, ROLES, type Permission, type Role } from "../lib/auth/permissions";
import { modelOptions } from "./helpers";

export interface AdminUser {
  _id: Types.ObjectId;
  username: string;
  email: string;
  passwordHash: string;
  role: Role;
  permissions: Permission[];
  isActive: boolean;
  mustChangePassword: boolean;
  tokenVersion: number;
  avatarMediaId: Types.ObjectId | null;
  lastLoginAt: Date | null;
  previousLoginAt: Date | null;
  disabledAt: Date | null;
  lastAuditId: Types.ObjectId | null;
  appliedAuditIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const adminUserSchema = new Schema<AdminUser>(
  {
    username: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 32 },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: "AUTHOR", required: true },
    permissions: { type: [String], enum: PERMISSIONS, default: [] },
    isActive: { type: Boolean, default: true, required: true },
    mustChangePassword: { type: Boolean, default: true, required: true },
    tokenVersion: { type: Number, default: 0, required: true },
    avatarMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset", default: null },
    lastLoginAt: { type: Date, default: null },
    previousLoginAt: { type: Date, default: null },
    disabledAt: { type: Date, default: null },
    lastAuditId: { type: Schema.Types.ObjectId, ref: "AuditLog", default: null },
    appliedAuditIds: { type: [Schema.Types.ObjectId], ref: "AuditLog", default: [] },
  },
  modelOptions("AdminUser"),
);

// فقط یک SUPER_ADMIN در کل مجموعه می‌تواند وجود داشته باشد؛ حذف/غیرفعال‌سازی او نیز در لایه مجوزها مسدود می‌شود.
adminUserSchema.index(
  { role: 1 },
  { unique: true, partialFilterExpression: { role: "SUPER_ADMIN" }, name: "uniq_super_admin" },
);
adminUserSchema.index({ isActive: 1, role: 1 });

export const AdminUser: Model<AdminUser> =
  (models.AdminUser as Model<AdminUser> | undefined) ?? model<AdminUser>("AdminUser", adminUserSchema);
