import "server-only";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { AdminUser } from "@/models";
import { escapeRegExp } from "@/lib/utils/regex";
import { normalizePersian } from "@/lib/utils/persian";
import type { Permission, Role } from "@/lib/auth/permissions";

export const ADMIN_USER_PAGE_SIZE = 10;

export type AdminUserRow = {
  id: string;
  username: string;
  email: string;
  role: Role;
  permissions: Permission[];
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
};

type LeanUser = {
  _id: Types.ObjectId;
  username: string;
  email: string;
  role: Role;
  permissions?: Permission[];
  isActive: boolean;
  mustChangePassword?: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
};

function toRow(u: LeanUser): AdminUserRow {
  return {
    id: u._id.toString(),
    username: u.username,
    email: u.email,
    role: u.role,
    permissions: u.permissions ?? [],
    isActive: u.isActive,
    mustChangePassword: !!u.mustChangePassword,
    lastLoginAt: u.lastLoginAt ?? null,
    createdAt: u.createdAt,
  };
}

export async function listAdminUsers(params: { q?: string; page: number }): Promise<{ items: AdminUserRow[]; total: number }> {
  await connectDB();
  const q = params.q ? normalizePersian(params.q).trim().slice(0, 100) : "";
  const filter: Record<string, unknown> = q
    ? { $or: [{ username: new RegExp(escapeRegExp(q), "i") }, { email: new RegExp(escapeRegExp(q), "i") }] }
    : {};
  const [docs, total] = await Promise.all([
    AdminUser.find(filter)
      .sort({ createdAt: 1, username: 1 })
      .skip(Math.max(0, (params.page - 1) * ADMIN_USER_PAGE_SIZE))
      .limit(ADMIN_USER_PAGE_SIZE)
      .lean<LeanUser[]>(),
    AdminUser.countDocuments(filter),
  ]);
  return { total, items: docs.map(toRow) };
}

export async function getAdminUser(id: string): Promise<AdminUserRow | null> {
  await connectDB();
  const doc = await AdminUser.findById(id).lean<LeanUser | null>();
  return doc ? toRow(doc) : null;
}
