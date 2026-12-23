import "server-only";
import { createHash } from "node:crypto";
import type { AuditAction, Prisma } from "@prisma/client";
import type { Tx } from "@/lib/db/prisma";

type AuditInput = {
  actorId: string;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  description: string;
  before?: Prisma.InputJsonValue | null;
  after?: Prisma.InputJsonValue | null;
  ipAddress?: string | null;
};

/** ثبت لاگ؛ باید با همان تراکنش تغییر اصلی صدا زده شود تا هر دو با هم ثبت یا لغو شوند. */
export async function writeAudit(tx: Tx, input: AuditInput) {
  return tx.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      description: input.description,
      beforeData: input.before ?? undefined,
      afterData: input.after ?? undefined,
      ipAddress: input.ipAddress ?? null,
    },
  });
}

type NewsLike = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  image: string | null;
  publisher: string;
  status: string;
  isFeatured: boolean;
  categoryId: string;
  publishedAt: Date | null;
  deletedAt?: Date | null;
};

/** تصویر خلاصه‌شده خبر برای ثبت در لاگ (متن کامل به‌صورت هش ثبت می‌شود). */
export function newsSnapshot(n: NewsLike): Prisma.InputJsonObject {
  return {
    title: n.title,
    slug: n.slug,
    excerpt: n.excerpt,
    image: n.image,
    publisher: n.publisher,
    status: n.status,
    isFeatured: n.isFeatured,
    categoryId: n.categoryId,
    publishedAt: n.publishedAt ? n.publishedAt.toISOString() : null,
    deletedAt: n.deletedAt ? n.deletedAt.toISOString() : null,
    contentLength: n.content.length,
    contentHash: createHash("sha256").update(n.content).digest("hex").slice(0, 16),
  };
}
