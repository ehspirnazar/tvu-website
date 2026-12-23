"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { assertAdmin, UnauthorizedError } from "@/lib/auth/session";
import { newsSchema } from "@/lib/validations/news";
import { type ActionResult, zodFieldErrors } from "@/lib/validations/common";
import { newsSnapshot, writeAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/utils/ip";
import { isObjectId } from "@/lib/utils/object-id";
import { normalizePersian } from "@/lib/utils/persian";

function revalidatePublic(slug?: string) {
  revalidatePath("/");
  revalidatePath("/news");
  if (slug) revalidatePath(`/news/${slug}`);
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/news");
  revalidatePath("/admin/logs");
}

function clean(input: unknown) {
  const raw = (input ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof raw[k] === "string" ? normalizePersian(raw[k] as string) : raw[k]);
  return {
    title: str("title"),
    slug: str("slug"),
    excerpt: str("excerpt"),
    content: str("content"),
    image: str("image"),
    publisher: str("publisher"),
    categoryId: raw.categoryId,
    status: raw.status,
    isFeatured: raw.isFeatured === true,
  };
}

async function guard<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof UnauthorizedError) return { ok: false, message: "نشست شما منقضی شده است. دوباره وارد شوید." };
    console.error("[news.action]", e);
    return { ok: false, message: "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کنید." };
  }
}

export async function createNewsAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async (): Promise<ActionResult<{ id: string }>> => {
    const admin = await assertAdmin();
    const parsed = newsSchema.safeParse(clean(input));
    if (!parsed.success) return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    const data = parsed.data;
    const ip = getClientIp(await headers());

    if (await prisma.news.findUnique({ where: { slug: data.slug } })) {
      return { ok: false, fieldErrors: { slug: "این شناسه قبلاً استفاده شده است." } };
    }
    if (!(await prisma.category.findUnique({ where: { id: data.categoryId } }))) {
      return { ok: false, fieldErrors: { categoryId: "دسته‌بندی انتخاب‌شده وجود ندارد." } };
    }

    try {
      const created = await prisma.$transaction(async (tx) => {
        const news = await tx.news.create({
          data: {
            title: data.title,
            slug: data.slug,
            excerpt: data.excerpt,
            content: data.content,
            image: data.image || null,
            publisher: data.publisher,
            categoryId: data.categoryId,
            status: data.status,
            isFeatured: data.isFeatured,
            publishedAt: data.status === "PUBLISHED" ? new Date() : null,
            deletedAt: null,
            createdById: admin.id,
            updatedById: admin.id,
          },
        });
        await writeAudit(tx, {
          actorId: admin.id,
          action: "CREATE",
          entityType: "News",
          entityId: news.id,
          description: `ایجاد خبر «${news.title}»`,
          after: newsSnapshot(news),
          ipAddress: ip,
        });
        return news;
      });
      revalidatePublic(created.slug);
      return { ok: true, data: { id: created.id }, message: "خبر با موفقیت ایجاد شد." };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        return { ok: false, fieldErrors: { slug: "این شناسه قبلاً استفاده شده است." } };
      }
      throw e;
    }
  });
}

export async function updateNewsAction(id: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  return guard<{ id: string }>(async (): Promise<ActionResult<{ id: string }>> => {
    const admin = await assertAdmin();
    if (!isObjectId(id)) return { ok: false, message: "شناسه خبر نامعتبر است." };
    const parsed = newsSchema.safeParse(clean(input));
    if (!parsed.success) return { ok: false, fieldErrors: zodFieldErrors(parsed.error), message: "ورودی‌ها را بررسی کنید." };
    const data = parsed.data;
    const ip = getClientIp(await headers());

    const existing = await prisma.news.findFirst({ where: { id, deletedAt: null } });
    if (!existing) return { ok: false, message: "این خبر پیدا نشد یا حذف شده است." };

    const slugOwner = await prisma.news.findUnique({ where: { slug: data.slug } });
    if (slugOwner && slugOwner.id !== id) return { ok: false, fieldErrors: { slug: "این شناسه قبلاً استفاده شده است." } };
    if (!(await prisma.category.findUnique({ where: { id: data.categoryId } }))) {
      return { ok: false, fieldErrors: { categoryId: "دسته‌بندی انتخاب‌شده وجود ندارد." } };
    }

    try {
      const updated = await prisma.$transaction(async (tx) => {
        const news = await tx.news.update({
          where: { id },
          data: {
            title: data.title,
            slug: data.slug,
            excerpt: data.excerpt,
            content: data.content,
            image: data.image || null,
            publisher: data.publisher,
            categoryId: data.categoryId,
            status: data.status,
            isFeatured: data.isFeatured,
            publishedAt: data.status === "PUBLISHED" ? (existing.publishedAt ?? new Date()) : existing.publishedAt,
            updatedById: admin.id,
          },
        });
        await writeAudit(tx, {
          actorId: admin.id,
          action: "UPDATE",
          entityType: "News",
          entityId: news.id,
          description: `ویرایش خبر «${news.title}»`,
          before: newsSnapshot(existing),
          after: newsSnapshot(news),
          ipAddress: ip,
        });
        return news;
      });
      revalidatePublic(existing.slug);
      revalidatePublic(updated.slug);
      return { ok: true, data: { id: updated.id }, message: "تغییرات ذخیره شد." };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        return { ok: false, fieldErrors: { slug: "این شناسه قبلاً استفاده شده است." } };
      }
      throw e;
    }
  });
}

export async function deleteNewsAction(id: string): Promise<ActionResult> {
  return guard(async (): Promise<ActionResult> => {
    const admin = await assertAdmin();
    if (!isObjectId(id)) return { ok: false, message: "شناسه خبر نامعتبر است." };
    const ip = getClientIp(await headers());

    const existing = await prisma.news.findFirst({ where: { id, deletedAt: null } });
    if (!existing) return { ok: false, message: "این خبر پیدا نشد یا قبلاً حذف شده است." };

    await prisma.$transaction(async (tx) => {
      const deleted = await tx.news.update({
        where: { id },
        data: { deletedAt: new Date(), isFeatured: false, updatedById: admin.id },
      });
      await writeAudit(tx, {
        actorId: admin.id,
        action: "DELETE",
        entityType: "News",
        entityId: id,
        description: `حذف (نرم) خبر «${existing.title}»`,
        before: newsSnapshot(existing),
        after: newsSnapshot(deleted),
        ipAddress: ip,
      });
    });
    revalidatePublic(existing.slug);
    return { ok: true, message: "خبر حذف شد." };
  });
}
