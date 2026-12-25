import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { PermissionDenied } from "@/components/admin/permission-denied";
import { QuickLinkForm } from "@/components/admin/quick-link-form";
import { DeleteTaxonomyButton } from "@/components/admin/delete-taxonomy-button";
import { QUICK_LINK_ENTITY_LABEL } from "@/components/admin/taxonomy-meta";
import { requireAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { getAdminQuickLinkById } from "@/services/admin-taxonomy.service";
import { formatJalaliDate } from "@/lib/utils/persian";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "ویرایش لینک سریع" };

export default async function EditQuickLinkPage({ params }: { params: Promise<{ id: string }> }) {
  if (isDemoMode()) return <DemoUnavailable title="ویرایش لینک سریع" />;
  const admin = await requireAdmin();
  if (!hasPermission(admin, "MANAGE_QUICK_LINKS")) {
    return (
      <PermissionDenied
        title="ویرایش لینک سریع"
        message="شما اجازه مدیریت لینک‌های سریع را ندارید. برای دریافت مجوز «مدیریت لینک‌های سریع» با مدیر ارشد هماهنگ کنید."
      />
    );
  }
  const { id } = await params;
  const item = await getAdminQuickLinkById(id);
  if (!item) notFound();

  return (
    <>
      <Breadcrumb
        items={[
          { label: "داشبورد", href: "/admin/dashboard" },
          { label: "لینک‌های سریع", href: "/admin/quick-links" },
          { label: "ویرایش" },
        ]}
      />
      <div className="mt-4" />
      <PageTitle
        title="ویرایش لینک سریع"
        description={`دامنه فعلی: ${item.host} — ایجاد: ${formatJalaliDate(item.createdAt, true)} — آخرین ویرایش: ${formatJalaliDate(item.updatedAt, true)}`}
        actions={
          <DeleteTaxonomyButton
            kind="quickLink"
            id={item.id}
            title={item.title}
            entityLabel={QUICK_LINK_ENTITY_LABEL}
            redirectTo="/admin/quick-links"
          />
        }
      />
      <QuickLinkForm
        mode="edit"
        id={item.id}
        defaultValues={{
          title: item.title,
          description: item.description ?? "",
          href: item.href,
          icon: item.icon,
          order: item.order,
          isActive: item.isActive,
          openInNewTab: item.openInNewTab,
        }}
      />
    </>
  );
}
