import { createHash } from "node:crypto";
import type { NewsStatus } from "@/models/enums";

type SnapshotLike = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  image: string | null;
  publisher: string;
  status: NewsStatus;
  isFeatured: boolean;
  categoryId: unknown;
  publishedAt: Date | null;
  deletedAt?: Date | null;
};

/** تصویر خلاصه‌شده خبر برای ثبت در لاگ (متن کامل فقط به‌صورت طول و هش ثبت می‌شود). */
export function newsSnapshot(n: SnapshotLike): Record<string, unknown> {
  return {
    title: n.title,
    slug: n.slug,
    excerpt: n.excerpt,
    image: n.image ?? null,
    publisher: n.publisher,
    status: n.status,
    isFeatured: n.isFeatured,
    categoryId: String(n.categoryId),
    publishedAt: n.publishedAt ? n.publishedAt.toISOString() : null,
    deletedAt: n.deletedAt ? n.deletedAt.toISOString() : null,
    contentLength: n.content.length,
    contentHash: createHash("sha256").update(n.content).digest("hex").slice(0, 16),
  };
}

export type { SnapshotLike as NewsSnapshotInput };
