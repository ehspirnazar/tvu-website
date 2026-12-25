import { Schema, model, models, type Model, type Types } from "mongoose";
import { NOTIFICATION_TYPES, type NotificationType } from "./enums";
import { modelOptions } from "./helpers";

export interface Notification {
  _id: Types.ObjectId;
  recipientId: Types.ObjectId;
  actorId: Types.ObjectId | null;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  entityType: string | null;
  entityId: Types.ObjectId | null;
  readAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<Notification>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: "AdminUser", required: true },
    actorId: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    // enum در مدل از ثابت NOTIFICATION_TYPES می‌آید؛ افزودن نوع جدید نیازمند هم‌گام‌سازی برچسب‌های UI است.
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    link: {
      type: String,
      default: null,
      maxlength: 500,
      validate: {
        validator: (v: string | null) => v === null || /^\/(?!\/)[A-Za-z0-9/_?=&.%\-\u0600-\u06FF]*$/.test(v),
        message: "پیوند اعلان باید یک مسیر داخلی معتبر باشد.",
      },
    },
    entityType: { type: String, default: null, maxlength: 60 },
    entityId: { type: Schema.Types.ObjectId, default: null },
    readAt: { type: Date, default: null },
  },
  modelOptions("Notification"),
);

notificationSchema.index({ recipientId: 1, readAt: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, createdAt: -1 });

export const Notification: Model<Notification> =
  (models.Notification as Model<Notification> | undefined) ??
  model<Notification>("Notification", notificationSchema);
