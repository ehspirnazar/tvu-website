import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { NewsForm } from "@/components/admin/news-form";
import { DeleteNewsButton } from "@/components/admin/delete-news-button";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminNewsById, listCategories } from "@/services/admin-news.service";
import { formatJalaliDate } from "@/lib/utils/persian";

export const metadata: Metadata = { title: "ویرایش خبر" };

export default async function EditNewsPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [news, categories] = await Promise.all([getAdminNewsById(id), listCategories()]);
  if (!news) notFound();

  return (
    <>
      <Breadcrumb items={[{ label: "داشبورد", href: "/admin/dashboard" }, { label: "اخبار", href: "/admin/news" }, { label: "ویرایش" }]} />
      <div className="mt-4" />
      <PageTitle
        title="ویرایش خبر"
        description={`ایجاد: ${formatJalaliDate(news.createdAt, true)} توسط ${news.createdBy.username} — آخرین ویرایش: ${formatJalaliDate(news.updatedAt, true)} توسط ${news.updatedBy.username}`}
        actions={<DeleteNewsButton id={news.id} title={news.title} redirectTo="/admin/news" />}
      />
      <NewsForm
        mode="edit"
        id={news.id}
        categories={categories}
        defaultValues={{
          title: news.title,
          slug: news.slug,
          excerpt: news.excerpt,
          content: news.content,
          image: news.image ?? "",
          publisher: news.publisher,
          categoryId: news.categoryId,
          // فرم فعلی تنها دو وضعیت DRAFT/PUBLISHED را پشتیبانی می‌کند؛ وضعیت‌های گردش‌کار در فاز بعد UI می‌گیرند.
          status: news.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
          isFeatured: news.isFeatured,
        }}
      />
    </>
  );
}
