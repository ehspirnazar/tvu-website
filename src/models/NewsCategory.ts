import { Schema, model, models, type Model, type Types } from "mongoose";
import { modelOptions } from "./helpers";

export interface NewsCategory {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description: string | null;
  order: number;
  isActive: boolean;
  lastAuditId: Types.ObjectId | null;
  appliedAuditIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const newsCategorySchema = new Schema<NewsCategory>(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 80 },
    description: { type: String, default: null, maxlength: 500 },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    lastAuditId: { type: Schema.Types.ObjectId, ref: "AuditLog", default: null },
    appliedAuditIds: { type: [Schema.Types.ObjectId], ref: "AuditLog", default: [] },
  },
  modelOptions("NewsCategory"),
);

newsCategorySchema.index({ isActive: 1, order: 1 });

export const NewsCategory: Model<NewsCategory> =
  (models.NewsCategory as Model<NewsCategory> | undefined) ??
  model<NewsCategory>("NewsCategory", newsCategorySchema);
