import { Schema, model, models, type Model, type Types } from "mongoose";
import { CONTENT_FORMATS, NEWS_STATUSES, type ContentFormat, type NewsStatus } from "./enums";
import { modelOptions } from "./helpers";

export interface News {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  contentText: string;
  contentFormat: ContentFormat;
  image: string | null;
  imageMediaId: Types.ObjectId | null;
  publisher: string;
  status: NewsStatus;
  isFeatured: boolean;
  publishedAt: Date | null;
  categoryId: Types.ObjectId;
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

const newsSchema = new Schema<News>(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 80 },
    excerpt: { type: String, required: true, trim: true, maxlength: 320 },
    content: { type: String, required: true, maxlength: 200_000 },
    contentText: { type: String, required: true, default: "", maxlength: 200_000 },
    contentFormat: { type: String, enum: CONTENT_FORMATS, default: "plain", required: true },
    image: { type: String, default: null, maxlength: 500 },
    imageMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset", default: null },
    publisher: { type: String, required: true, trim: true, default: "روابط عمومی دانشگاه", maxlength: 80 },
    status: { type: String, enum: NEWS_STATUSES, default: "DRAFT", required: true },
    isFeatured: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
    categoryId: { type: Schema.Types.ObjectId, ref: "NewsCategory", required: true },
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
  modelOptions("News"),
);

newsSchema.index({ status: 1, deletedAt: 1, publishedAt: -1 });
newsSchema.index({ categoryId: 1, status: 1, deletedAt: 1, publishedAt: -1 });
newsSchema.index({ authorId: 1, updatedAt: -1 });
newsSchema.index({ isFeatured: 1, status: 1, publishedAt: -1 });
newsSchema.index({ title: "text", excerpt: "text", contentText: "text" }, { name: "news_text_search" });

export const News: Model<News> = (models.News as Model<News> | undefined) ?? model<News>("News", newsSchema);
