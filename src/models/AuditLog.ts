import { Schema, Types, model, models, type Model } from "mongoose";
import { AUDIT_ACTIONS, AUDIT_STATUSES, type AuditAction, type AuditStatus } from "./enums";
import { modelOptions } from "./helpers";

export interface AuditLog {
  _id: Types.ObjectId;
  auditId: Types.ObjectId;
  actorId: Types.ObjectId;
  action: AuditAction;
  entityType: string;
  entityId: Types.ObjectId | null;
  description: string;
  beforeData: unknown;
  afterData: unknown;
  ipAddress: string | null;
  status: AuditStatus;
  attempts: number;
  lastError: string | null;
  committedAt: Date | null;
  recoveredAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const auditLogSchema = new Schema<AuditLog>(
  {
    auditId: { type: Schema.Types.ObjectId, required: true, default: () => new Types.ObjectId() },
    actorId: { type: Schema.Types.ObjectId, ref: "AdminUser", required: true },
    action: { type: String, enum: AUDIT_ACTIONS, required: true },
    entityType: { type: String, required: true, maxlength: 60 },
    entityId: { type: Schema.Types.ObjectId, default: null },
    description: { type: String, required: true, maxlength: 500 },
    beforeData: { type: Schema.Types.Mixed, default: null },
    afterData: { type: Schema.Types.Mixed, default: null },
    ipAddress: { type: String, default: null, maxlength: 100 },
    status: { type: String, enum: AUDIT_STATUSES, default: "PENDING", required: true },
    attempts: { type: Number, default: 1, min: 1 },
    lastError: { type: String, default: null, maxlength: 1000 },
    committedAt: { type: Date, default: null },
    recoveredAt: { type: Date, default: null },
  },
  modelOptions("AuditLog"),
);

auditLogSchema.index({ status: 1, createdAt: 1 });
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });
auditLogSchema.index({ auditId: 1 }, { unique: true, name: "auditId_unique" });
// unique روی فیلد auditId حذف شده تا فقط یک ایندکس یکتا با نام مشخص ساخته شود.

export class AuditLogImmutableError extends Error {
  code = "AUDIT_LOG_IMMUTABLE";
  constructor(message = "AuditLog فقط افزودنی است؛ ویرایش یا حذف آن مجاز نیست.") {
    super(message);
    this.name = "AuditLogImmutableError";
  }
}

const ALLOWED_UPDATE_FIELDS = new Set([
  "status",
  "committedAt",
  "recoveredAt",
  "lastError",
  "attempts",
  "updatedAt",
]);

function assertAllowedAuditUpdate(update: unknown): void {
  if (!update || typeof update !== "object" || Array.isArray(update)) {
    throw new AuditLogImmutableError("به‌روزرسانی AuditLog با این ساختار مجاز نیست.");
  }
  for (const [operator, value] of Object.entries(update as Record<string, unknown>)) {
    if (operator === "$set" || operator === "$setOnInsert") {
      if (!value || typeof value !== "object") throw new AuditLogImmutableError();
      for (const field of Object.keys(value as Record<string, unknown>)) {
        if (!ALLOWED_UPDATE_FIELDS.has(field)) {
          throw new AuditLogImmutableError(`تغییر فیلد «${field}» در AuditLog مجاز نیست.`);
        }
      }
    } else if (operator === "$inc") {
      if (!value || typeof value !== "object") throw new AuditLogImmutableError();
      for (const field of Object.keys(value as Record<string, unknown>)) {
        if (field !== "attempts") throw new AuditLogImmutableError("افزایش فقط برای attempts مجاز است.");
      }
    } else {
      throw new AuditLogImmutableError(`عملگر «${operator}» در AuditLog مجاز نیست.`);
    }
  }
}

// فقط تغییر وضعیت/زمان commit/بازیابی/خطا و شمارنده تلاش از طریق updateOne مجاز است.
auditLogSchema.pre("updateOne", function () {
  assertAllowedAuditUpdate(this.getUpdate());
});
auditLogSchema.pre("updateMany", function () {
  throw new AuditLogImmutableError("به‌روزرسانی گروهی AuditLog مجاز نیست.");
});
auditLogSchema.pre("findOneAndUpdate", function () {
  assertAllowedAuditUpdate(this.getUpdate());
});
auditLogSchema.pre("replaceOne", function () {
  throw new AuditLogImmutableError("جایگزینی سند AuditLog مجاز نیست.");
});
auditLogSchema.pre("findOneAndReplace", function () {
  throw new AuditLogImmutableError("جایگزینی سند AuditLog مجاز نیست.");
});
auditLogSchema.pre("deleteOne", function () {
  throw new AuditLogImmutableError("حذف AuditLog مجاز نیست.");
});
auditLogSchema.pre("deleteMany", function () {
  throw new AuditLogImmutableError("حذف گروهی AuditLog مجاز نیست.");
});
auditLogSchema.pre("findOneAndDelete", function () {
  throw new AuditLogImmutableError("حذف AuditLog مجاز نیست.");
});
auditLogSchema.pre("save", function () {
  if (!this.isNew) throw new AuditLogImmutableError("ویرایش سند ذخیره‌شده AuditLog مجاز نیست.");
});

export const AuditLog: Model<AuditLog> =
  (models.AuditLog as Model<AuditLog> | undefined) ?? model<AuditLog>("AuditLog", auditLogSchema);
