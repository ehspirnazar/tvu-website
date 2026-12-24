import { Schema, model, models, type Model, type Types } from "mongoose";
import { QUICK_LINK_ICONS, type QuickLinkIcon } from "./enums";
import { modelOptions } from "./helpers";

export interface QuickLink {
  _id: Types.ObjectId;
  title: string;
  description: string | null;
  href: string;
  host: string;
  icon: QuickLinkIcon;
  order: number;
  isActive: boolean;
  openInNewTab: boolean;
  lastAuditId: Types.ObjectId | null;
  appliedAuditIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const quickLinkSchema = new Schema<QuickLink>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: null, maxlength: 500 },
    href: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
      validate: {
        validator: (v: string) => /^https:\/\/[^\s]+$/i.test(v) || /^http:\/\/[^\s]+$/i.test(v),
        message: "نشانی لینک باید با http:// یا https:// شروع شود.",
      },
    },
    host: { type: String, required: true, trim: true, maxlength: 255 },
    icon: { type: String, enum: QUICK_LINK_ICONS, required: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    openInNewTab: { type: Boolean, default: true },
    lastAuditId: { type: Schema.Types.ObjectId, ref: "AuditLog", default: null },
    appliedAuditIds: { type: [Schema.Types.ObjectId], ref: "AuditLog", default: [] },
  },
  modelOptions("QuickLink"),
);

quickLinkSchema.index({ isActive: 1, order: 1 });

export const QuickLink: Model<QuickLink> =
  (models.QuickLink as Model<QuickLink> | undefined) ?? model<QuickLink>("QuickLink", quickLinkSchema);
