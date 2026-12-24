import { Schema, model, models, type Model, type Types } from "mongoose";
import { EDUCATION_ICONS, type EducationIcon } from "./enums";
import { modelOptions } from "./helpers";

export interface EducationCategory {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  summary: string;
  description: string;
  skills: string[];
  icon: EducationIcon;
  image: string | null;
  imageMediaId: Types.ObjectId | null;
  order: number;
  isActive: boolean;
  lastAuditId: Types.ObjectId | null;
  appliedAuditIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const educationCategorySchema = new Schema<EducationCategory>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 80 },
    summary: { type: String, required: true, trim: true, maxlength: 320 },
    description: { type: String, required: true, maxlength: 5000 },
    skills: { type: [String], default: [] },
    icon: { type: String, enum: EDUCATION_ICONS, required: true },
    image: { type: String, default: null, maxlength: 500 },
    imageMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset", default: null },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    lastAuditId: { type: Schema.Types.ObjectId, ref: "AuditLog", default: null },
    appliedAuditIds: { type: [Schema.Types.ObjectId], ref: "AuditLog", default: [] },
  },
  modelOptions("EducationCategory"),
);

educationCategorySchema.index({ isActive: 1, order: 1 });

export const EducationCategory: Model<EducationCategory> =
  (models.EducationCategory as Model<EducationCategory> | undefined) ??
  model<EducationCategory>("EducationCategory", educationCategorySchema);
