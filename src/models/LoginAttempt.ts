import { Schema, model, models, type Model } from "mongoose";
import { modelOptions } from "./helpers";

/** محدودسازی تلاش‌های ناموفق؛ _id همان کلید یکتای محدودسازی است. */
export interface LoginAttempt {
  _id: string;
  count: number;
  firstAttemptAt: Date;
  lockedUntil: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const loginAttemptSchema = new Schema<LoginAttempt>(
  {
    _id: { type: String, required: true },
    count: { type: Number, default: 0, required: true },
    firstAttemptAt: { type: Date, default: () => new Date(), required: true },
    lockedUntil: { type: Date, default: null },
  },
  modelOptions("LoginAttempt"),
);

loginAttemptSchema.index({ lockedUntil: 1 });

export const LoginAttempt: Model<LoginAttempt> =
  (models.LoginAttempt as Model<LoginAttempt> | undefined) ??
  model<LoginAttempt>("LoginAttempt", loginAttemptSchema);
