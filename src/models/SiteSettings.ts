import { Schema, model, models, type Model, type Types } from "mongoose";
import { modelOptions } from "./helpers";

export type SitePalette = "blueprint" | "teal" | "amber";

export interface SectionImages {
  hero: string | null;
  news: string | null;
  fields: string | null;
  services: string | null;
}

/** سند تکی تنظیمات سایت؛ _id همیشه «site» است. */
export interface SiteSettings {
  _id: string;
  siteName: string;
  logoMediaId: Types.ObjectId | null;
  heroImageMediaId: Types.ObjectId | null;
  defaultNewsImageMediaId: Types.ObjectId | null;
  sectionImages: SectionImages;
  primaryPalette: SitePalette;
  updatedById: Types.ObjectId | null;
  lastAuditId: Types.ObjectId | null;
  appliedAuditIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const sectionImagesSchema = new Schema<SectionImages>(
  {
    hero: { type: String, default: null, maxlength: 500 },
    news: { type: String, default: null, maxlength: 500 },
    fields: { type: String, default: null, maxlength: 500 },
    services: { type: String, default: null, maxlength: 500 },
  },
  { _id: false },
);

const siteSettingsSchema = new Schema<SiteSettings>(
  {
    _id: { type: String, default: "site" },
    siteName: { type: String, default: "دانشگاه ملی مهارت", required: true, maxlength: 120 },
    logoMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset", default: null },
    heroImageMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset", default: null },
    defaultNewsImageMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset", default: null },
    sectionImages: {
      type: sectionImagesSchema,
      default: () => ({ hero: null, news: null, fields: null, services: null }),
    },
    primaryPalette: { type: String, enum: ["blueprint", "teal", "amber"], default: "blueprint", required: true },
    updatedById: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    lastAuditId: { type: Schema.Types.ObjectId, ref: "AuditLog", default: null },
    appliedAuditIds: { type: [Schema.Types.ObjectId], ref: "AuditLog", default: [] },
  },
  modelOptions("SiteSettings"),
);

export const SiteSettings: Model<SiteSettings> =
  (models.SiteSettings as Model<SiteSettings> | undefined) ??
  model<SiteSettings>("SiteSettings", siteSettingsSchema);
