import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/form";
import { Badge, Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { DeleteEntryButton } from "@/components/admin/delete-entry-button";
import { ContentWorkflowPanel } from "@/components/admin/content-workflow-panel";
import { CONTENT_STATUS_META } from "@/components/admin/content-status";
import { requireAdmin } from "@/lib/auth/session";
import { canEditContent, canPublishContent, canReviewContent } from "@/lib/auth/permissions";
import { getAdminEntryById } from "@/services/admin-content.service";
import { formatJalaliDate } from "@/lib/utils/persian";
import { contentToEditorHtml } from "@/lib/content/rich-text";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "ویرایش اطلاعیه" };

export default async function EditAnnouncementPage({ params }: { params: Promise<{ id: string }> }) {
  if (isDemoMode()) return <DemoUnavailable title="ویرایش اطلاعیه" />;
  const admin = await requireAdmin();
  const { id } = await params;
  const entry = await getAdminEntryById("announcements", id);
  if (!entry) notFound();

  const isOwner = entry.authorId === admin.id;
  const editable = canEditContent(admin, "ANNOUNCEMENTS", { authorId: entry.authorId });
  const canSubmit = (isOwner || admin.role === "SUPER_ADMIN") && (entry.status === "DRAFT" || entry.status === "REJECTED");
  const canReview = canReviewContent(admin, "ANNOUNCEMENTS") && entry.status === "PENDING_REVIEW";
  const canPublish = canPublishContent(admin, "ANNOUNCEMENTS");

  const notice =
    entry.status === "PENDING_REVIEW"
      ? "این اطلاعیه در صف بررسی است؛ با ذخیره تغییرات به «پیش‌نویس» برمی‌گردد و باید دوباره برای بررسی ارسال شود."
      : entry.status === "REJECTED"
        ? "این اطلاعیه رد شده است؛ با ذخیره تغییرات به «پیش‌نویس» برمی‌گردد و می‌توانید آن را اصلاح و دوباره ارسال کنید."
        : undefined;

  return (
    <>
      <Breadcrumb
        items={[
          { label: "داشبورد", href: "/admin/dashboard" },
          { label: "اطلاعیه‌ها", href: "/admin/announcements" },
          { label: "ویرایش" },
        ]}
      />
      <div className="mt-4" />
      <PageTitle
        title="ویرایش اطلاعیه"
        description={`ایجاد: ${formatJalaliDate(entry.createdAt, true)} توسط ${entry.createdBy.username} — آخرین ویرایش: ${formatJalaliDate(entry.updatedAt, true)} توسط ${entry.updatedBy.username}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={CONTENT_STATUS_META[entry.status].tone}>{CONTENT_STATUS_META[entry.status].label}</Badge>
            {editable && <DeleteEntryButton kind="announcements" id={entry.id} title={entry.title} redirectTo="/admin/announcements" />}
          </div>
        }
      />
      <ContentWorkflowPanel
        section="ANNOUNCEMENTS"
        id={entry.id}
        status={entry.status}
        reviewNote={entry.reviewNote}
        canSubmit={canSubmit}
        canReview={canReview}
      />
      {editable ? (
        <AnnouncementForm
          mode="edit"
          id={entry.id}
          canPublish={canPublish}
          notice={notice}
          defaultValues={{
            title: entry.title,
            slug: entry.slug,
            summary: entry.summary,
            content: contentToEditorHtml(entry.content, entry.contentFormat),
            contentFormat: "html",
            image: entry.image ?? "",
            priority: entry.priority ?? "normal",
            isPinned: !!entry.isPinned,
            expiresAt: entry.expiresAt ? entry.expiresAt.toISOString() : "",
            status: entry.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
          }}
        />
      ) : (
        <Alert tone="danger">شما اجازه ویرایش متن این اطلاعیه را ندارید. فقط می‌توانید آن را بررسی کنید.</Alert>
      )}
    </>
  );
}
