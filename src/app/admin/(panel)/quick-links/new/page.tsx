import type { Metadata } from "next";
import { Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { PermissionDenied } from "@/components/admin/permission-denied";
import { QuickLinkForm } from "@/components/admin/quick-link-form";
import { requireAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "لینک سریع جدید" };

export default async function NewQuickLinkPage() {
  if (isDemoMode()) return <DemoUnavailable title="لینک سریع جدید" />;
  const admin = await requireAdmin();
  if (!hasPermission(admin, "MANAGE_QUICK_LINKS")) {
    return (
      <PermissionDenied
        title="لینک سریع جدید"
        message="شما اجازه مدیریت لینک‌های سریع را ندارید. برای دریافت مجوز «مدیریت لینک‌های سریع» با مدیر ارشد هماهنگ کنید."
      />
    );
  }
  return (
    <>
      <Breadcrumb
        items={[
          { label: "داشبورد", href: "/admin/dashboard" },
          { label: "لینک‌های سریع", href: "/admin/quick-links" },
          { label: "لینک جدید" },
        ]}
      />
      <div className="mt-4" />
      <PageTitle title="ایجاد لینک سریع جدید" />
      <QuickLinkForm
        mode="create"
        defaultValues={{
          title: "",
          description: "",
          href: "",
          icon: "layout",
          order: 0,
          isActive: true,
          openInNewTab: true,
        }}
      />
    </>
  );
}
