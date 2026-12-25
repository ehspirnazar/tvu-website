import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/form";
import { Badge, Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { NewsForm } from "@/components/admin/news-form";
import { DeleteNewsButton } from "@/components/admin/delete-news-button";
import { ContentWorkflowPanel } from "@/components/admin/content-workflow-panel";
import { requireAdmin } from "@/lib/auth/session";
import { canEditContent, canPublishContent, canReviewContent } from "@/lib/auth/permissions";
import { getAdminNewsById, listCategories } from "@/services/admin-news.service";
import { formatJalaliDate } from "@/lib/utils/persian";
import { contentToEditorHtml } from "@/lib/content/rich-text";
import { NEWS_STATUS_LABELS } from "@/lib/news/workflow";
import type { NewsStatus } from "@/models/enums";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "ویرایش خبر" };

const STATUS_TONE: Record<NewsStatus, "success" | "amber" | "teal" | "danger"> = {
  DRAFT: "amber",
  PENDING_REVIEW: "teal",
  PUBLISHED: "success",
  REJECTED: "danger",
};

export default async function EditNewsPage({ params }: { params: Promise<{ id: string }> }) {
  if (isDemoMode()) return <DemoUnavailable title="ویرایش خبر" />;
  const admin = await requireAdmin();
  const { id } = await params;
  const [news, categories] = await Promise.all([getAdminNewsById(id), listCategories()]);
  if (!news) notFound();

  const isOwner = news.authorId === admin.id;
  const editable = canEditContent(admin, "NEWS", { authorId: news.authorId });
  // همان قواعد سمت سرور در اکشن‌های گردش کاری (پنل فقط نمای UI را کنترل می‌کند).
  const canSubmit = (isOwner || admin.role === "SUPER_ADMIN") && (news.status === "DRAFT" || news.status === "REJECTED");
  const canReview = canReviewContent(admin, "NEWS") && news.status === "PENDING_REVIEW";
  const canPublish = canPublishContent(admin, "NEWS");

  const notice =
    news.status === "PENDING_REVIEW"
      ? "این خبر در صف بررسی است؛ با ذخیره تغییرات به «پیش‌نویس» برمی‌گردد و باید دوباره برای بررسی ارسال شود."
      : news.status === "REJECTED"
        ? "این خبر رد شده است؛ با ذخیره تغییرات به «پیش‌نویس» برمی‌گردد و می‌توانید آن را اصلاح و دوباره ارسال کنید."
        : undefined;

  return (
    <>
      <Breadcrumb items={[{ label: "داشبورد", href: "/admin/dashboard" }, { label: "اخبار", href: "/admin/news" }, { label: "ویرایش" }]} />
      <div className="mt-4" />
      <PageTitle
        title="ویرایش خبر"
        description={`ایجاد: ${formatJalaliDate(news.createdAt, true)} توسط ${news.createdBy.username} — آخرین ویرایش: ${formatJalaliDate(news.updatedAt, true)} توسط ${news.updatedBy.username}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={STATUS_TONE[news.status]}>{NEWS_STATUS_LABELS[news.status]}</Badge>
            {editable && <DeleteNewsButton id={news.id} title={news.title} redirectTo="/admin/news" />}
          </div>
        }
      />
      <ContentWorkflowPanel
        section="NEWS"
        id={news.id}
        status={news.status}
        reviewNote={news.reviewNote}
        canSubmit={canSubmit}
        canReview={canReview}
      />
      {editable ? (
        <NewsForm
          mode="edit"
          id={news.id}
          categories={categories}
          canPublish={canPublish}
          notice={notice}
          defaultValues={{
            title: news.title,
            slug: news.slug,
            excerpt: news.excerpt,
            content: contentToEditorHtml(news.content, news.contentFormat),
            contentFormat: "html",
            image: news.image ?? "",
            publisher: news.publisher,
            categoryId: news.categoryId,
            // فرم تنها دو وضعیت پیش‌نویس/منتشرشده را دارد؛ ذخیره خبرِ در صف بررسی یا ردشده آن را به پیش‌نویس برمی‌گرداند.
            status: news.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
            isFeatured: news.isFeatured,
          }}
        />
      ) : (
        <Alert tone="danger">شما اجازه ویرایش متن این خبر را ندارید. فقط می‌توانید آن را بررسی کنید.</Alert>
      )}
    </>
  );
}
