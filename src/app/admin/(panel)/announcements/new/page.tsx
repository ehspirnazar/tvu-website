import type { Metadata } from "next";
import { Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { requireAdmin } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/permissions";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "اطلاعیه جدید" };

export default async function NewAnnouncementPage() {
  if (isDemoMode()) return <DemoUnavailable title="اطلاعیه جدید" />;
  const admin = await requireAdmin();
  return (
    <>
      <Breadcrumb
        items={[
          { label: "داشبورد", href: "/admin/dashboard" },
          { label: "اطلاعیه‌ها", href: "/admin/announcements" },
          { label: "اطلاعیه جدید" },
        ]}
      />
      <div className="mt-4" />
      <PageTitle title="ایجاد اطلاعیه جدید" />
      <AnnouncementForm
        mode="create"
        canPublish={canPublishContent(admin, "ANNOUNCEMENTS")}
        defaultValues={{
          title: "",
          slug: "",
          summary: "",
          content: "",
          contentFormat: "html",
          image: "",
          priority: "normal",
          isPinned: false,
          expiresAt: "",
          status: "DRAFT",
        }}
      />
    </>
  );
}
