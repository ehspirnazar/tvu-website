import { Types } from "mongoose";
import { AuditLog, type AuditAction } from "../../src/models";

export type ScriptAuditInput = {
  actorId: string | Types.ObjectId;
  action: AuditAction;
  entityType: string;
  entityId: string | Types.ObjectId;
  description: string;
  before?: unknown;
  after?: unknown;
  ipAddress?: string | null;
};

function oid(value: string | Types.ObjectId): Types.ObjectId {
  return value instanceof Types.ObjectId ? value : new Types.ObjectId(value);
}

/** نسخه سازگار با اسکریپت‌های Node از الگوی Pending Audit (بدون وابستگی به server-only). */
export async function beginScriptAudit(input: ScriptAuditInput): Promise<{ auditId: Types.ObjectId; entityId: Types.ObjectId }> {
  const auditId = new Types.ObjectId();
  const entityId = oid(input.entityId);
  await AuditLog.create({
    _id: auditId,
    auditId,
    actorId: oid(input.actorId),
    action: input.action,
    entityType: input.entityType,
    entityId,
    description: input.description.slice(0, 500),
    beforeData: input.before ?? null,
    afterData: input.after ?? null,
    ipAddress: input.ipAddress ?? null,
    status: "PENDING",
    attempts: 1,
  });
  return { auditId, entityId };
}

export async function commitScriptAudit(auditId: Types.ObjectId): Promise<void> {
  await AuditLog.updateOne(
    { auditId, status: "PENDING" },
    { $set: { status: "COMMITTED", committedAt: new Date(), lastError: null }, $inc: { attempts: 1 } },
  );
}

export async function failScriptAudit(auditId: Types.ObjectId, error: unknown): Promise<void> {
  try {
    await AuditLog.updateOne(
      { auditId, status: "PENDING" },
      {
        $set: {
          status: "FAILED",
          recoveredAt: new Date(),
          lastError: (error instanceof Error ? `${error.name}: ${error.message}` : "UnknownError").slice(0, 800),
        },
        $inc: { attempts: 1 },
      },
    );
  } catch {
    // اگر دیتابیس در دسترس نیست رکورد PENDING می‌ماند و Recovery بعداً تعیین‌تکلیف می‌کند.
  }
}
