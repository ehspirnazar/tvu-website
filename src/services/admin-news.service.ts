import "server-only";
import type { NewsStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { isObjectId } from "@/lib/utils/object-id";
import { normalizePersian } from "@/lib/utils/persian";

export const ADMIN_PAGE_SIZE = 10;

export async function listAdminNews(params: { q?: string; status?: NewsStatus; page: number }) {
  const q = params.q ? normalizePersian(params.q).trim().slice(0, 100) : "";
  const where: Prisma.NewsWhereInput = {
    deletedAt: null,
    ...(params.status ? { status: params.status } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { excerpt: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.news.count({ where }),
    prisma.news.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (params.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      include: { category: { select: { name: true } }, updatedBy: { select: { username: true } } },
    }),
  ]);
  return { total, items };
}

export function getAdminNewsById(id: string) {
  if (!isObjectId(id)) return Promise.resolve(null);
  return prisma.news.findFirst({
    where: { id, deletedAt: null },
    include: {
      category: true,
      createdBy: { select: { username: true } },
      updatedBy: { select: { username: true } },
    },
  });
}

export function listCategories() {
  return prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
}

export async function getDashboardStats() {
  const base = { deletedAt: null } as const;
  const [total, published, drafts, featured, recentActivityCount, recentLogs] = await Promise.all([
    prisma.news.count({ where: base }),
    prisma.news.count({ where: { ...base, status: "PUBLISHED" } }),
    prisma.news.count({ where: { ...base, status: "DRAFT" } }),
    prisma.news.count({ where: { ...base, isFeatured: true, status: "PUBLISHED" } }),
    prisma.auditLog.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 3600_000) } } }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { actor: { select: { username: true } } },
    }),
  ]);
  return { total, published, drafts, featured, recentActivityCount, recentLogs };
}
