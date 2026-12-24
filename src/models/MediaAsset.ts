import { Schema, model, models, type Model, type Types } from "mongoose";
import { MEDIA_MIME_TYPES, type MediaMimeType } from "./enums";
import { modelOptions } from "./helpers";

export interface MediaAsset {
  _id: Types.ObjectId;
  storageKey: string;
  url: string;
  originalName: string;
  mimeType: MediaMimeType;
  size: number;
  width: number | null;
  height: number | null;
  checksum: string | null;
  uploadedById: Types.ObjectId;
  deletedAt: Date | null;
  lastAuditId: Types.ObjectId | null;
  appliedAuditIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const mediaAssetSchema = new Schema<MediaAsset>(
  {
    storageKey: { type: String, required: true, unique: true, trim: true, maxlength: 160 },
    url: { type: String, required: true, trim: true, maxlength: 500 },
    originalName: { type: String, required: true, trim: true, maxlength: 255 },
    mimeType: { type: String, enum: MEDIA_MIME_TYPES, required: true },
    size: { type: Number, required: true, min: 1, max: 5 * 1024 * 1024 },
    width: { type: Number, default: null, min: 1 },
    height: { type: Number, default: null, min: 1 },
    checksum: { type: String, default: null, maxlength: 128 },
    uploadedById: { type: Schema.Types.ObjectId, ref: "AdminUser", required: true },
    deletedAt: { type: Date, default: null },
    lastAuditId: { type: Schema.Types.ObjectId, ref: "AuditLog", default: null },
    appliedAuditIds: { type: [Schema.Types.ObjectId], ref: "AuditLog", default: [] },
  },
  modelOptions("MediaAsset"),
);

mediaAssetSchema.index({ createdAt: -1 });
mediaAssetSchema.index({ uploadedById: 1, createdAt: -1 });
mediaAssetSchema.index({ checksum: 1 });

export const MediaAsset: Model<MediaAsset> =
  (models.MediaAsset as Model<MediaAsset> | undefined) ??
  model<MediaAsset>("MediaAsset", mediaAssetSchema);
