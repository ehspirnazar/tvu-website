import "server-only";
import type { AuditAction, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export const LOG_PAGE_SIZE = 15;

export async function listAuditLogs(params: { action?: AuditAction; order: "asc" | "desc"; page: number }) {
  const where: Prisma.AuditLogWhereInput = params.action ? { action: params.action } : {};
  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: [{ createdAt: params.order }, { id: params.order }],
      skip: (params.page - 1) * LOG_PAGE_SIZE,
      take: LOG_PAGE_SIZE,
      include: { actor: { select: { username: true } } },
    }),
  ]);
  return { total, items };
}
