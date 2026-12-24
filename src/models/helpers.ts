import type { SchemaOptions } from "mongoose";

function serialize<T extends object>(_doc: unknown, ret: T): T {
  const target = ret as Record<string, unknown>;
  if (target._id !== undefined) target.id = String(target._id);
  delete target._id;
  delete target.__v;
  // هش رمز هرگز نباید در خروجی JSON/Object قرار بگیرد.
  delete target.passwordHash;
  return ret;
}

/** تنظیمات مشترک همه Schemaها: timestamps، تبدیل _id به id و حذف فیلد حساس passwordHash. */
export function modelOptions(collection: string, extra?: Record<string, unknown>) {
  return {
    timestamps: true,
    versionKey: "version",
    collection,
    toJSON: { transform: serialize },
    toObject: { transform: serialize },
    ...extra,
  };
}

export type { SchemaOptions };
