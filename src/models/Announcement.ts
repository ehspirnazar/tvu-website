import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  ANNOUNCEMENT_PRIORITIES,
  CONTENT_FORMATS,
  NEWS_STATUSES,
  type AnnouncementPriority,
  type ContentFormat,
  type NewsStatus,
} from "./enums";
import { modelOptions } from "./helpers";

export interface Announcement {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  summary: string;
  content: string;
  contentText: string;
  contentFormat: ContentFormat;
  image: string | null;
  imageMediaId: Types.ObjectId | null;
  priority: AnnouncementPriority;
  isPinned: boolean;
  status: NewsStatus;
  publishedAt: Date | null;
  expiresAt: Date | null;
  authorId: Types.ObjectId;
  updatedById: Types.ObjectId;
  submittedAt: Date | null;
  reviewedById: Types.ObjectId | null;
  reviewedAt: Date | null;
  reviewNote: string | null;
  deletedAt: Date | null;
  lastAuditId: Types.ObjectId | null;
  appliedAuditIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const announcementSchema = new Schema<Announcement>(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 80 },
    summary: { type: String, required: true, trim: true, maxlength: 320 },
    content: { type: String, required: true, maxlength: 200_000 },
    contentText: { type: String, required: true, default: "", maxlength: 200_000 },
    contentFormat: { type: String, enum: CONTENT_FORMATS, default: "plain", required: true },
    image: { type: String, default: null, maxlength: 500 },
    imageMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset", default: null },
    priority: { type: String, enum: ANNOUNCEMENT_PRIORITIES, default: "normal", required: true },
    isPinned: { type: Boolean, default: false },
    status: { type: String, enum: NEWS_STATUSES, default: "DRAFT", required: true },
    publishedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    authorId: { type: Schema.Types.ObjectId, ref: "AdminUser", required: true },
    updatedById: { type: Schema.Types.ObjectId, ref: "AdminUser", required: true },
    submittedAt: { type: Date, default: null },
    reviewedById: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, default: null, maxlength: 1000 },
    deletedAt: { type: Date, default: null },
    lastAuditId: { type: Schema.Types.ObjectId, ref: "AuditLog", default: null },
    appliedAuditIds: { type: [Schema.Types.ObjectId], ref: "AuditLog", default: [] },
  },
  modelOptions("Announcement"),
);

announcementSchema.index({ status: 1, deletedAt: 1, publishedAt: -1 });
announcementSchema.index({ isPinned: -1, publishedAt: -1 });
announcementSchema.index({ expiresAt: 1 });
announcementSchema.index({ authorId: 1, updatedAt: -1 });

export const Announcement: Model<Announcement> =
  (models.Announcement as Model<Announcement> | undefined) ??
  model<Announcement>("Announcement", announcementSchema);
