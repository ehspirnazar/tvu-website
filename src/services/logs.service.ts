import "server-only";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { AdminUser, AuditLog, type AuditAction } from "@/models";

export const LOG_PAGE_SIZE = 15;

export async function listAuditLogs(params: { action?: AuditAction; order: "asc" | "desc"; page: number }) {
  await connectDB();
  const filter: Record<string, unknown> = { status: "COMMITTED" };
  if (params.action) filter.action = params.action;

  const [total, logs] = await Promise.all([
    AuditLog.countDocuments(filter),
    AuditLog.find(filter)
      .sort({ createdAt: params.order, _id: params.order })
      .skip((params.page - 1) * LOG_PAGE_SIZE)
      .limit(LOG_PAGE_SIZE)
      .select("action entityType entityId description ipAddress beforeData afterData createdAt actorId")
      .lean<
        Array<{
          _id: Types.ObjectId;
          action: AuditAction;
          entityType: string;
          entityId: Types.ObjectId | null;
          description: string;
          ipAddress: string | null;
          beforeData: unknown;
          afterData: unknown;
          createdAt: Date;
          actorId: Types.ObjectId;
        }>
      >(),
  ]);

  const actorIds = Array.from(new Set(logs.map((l) => l.actorId.toString())));
  const actors = await AdminUser.find({ _id: { $in: actorIds } })
    .select("username")
    .lean<Array<{ _id: Types.ObjectId; username: string }>>();
  const actorMap = new Map(actors.map((u) => [u._id.toString(), u.username]));

  const items = logs.map((l) => ({
    id: l._id.toString(),
    action: l.action,
    entityType: l.entityType,
    entityId: l.entityId ? l.entityId.toString() : null,
    description: l.description,
    ipAddress: l.ipAddress ?? null,
    beforeData: l.beforeData ?? null,
    afterData: l.afterData ?? null,
    createdAt: l.createdAt,
    actor: { username: actorMap.get(l.actorId.toString()) ?? "" },
  }));
  return { total, items };
}
