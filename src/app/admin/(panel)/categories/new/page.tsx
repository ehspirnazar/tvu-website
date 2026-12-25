import type { Metadata } from "next";
import { Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { PermissionDenied } from "@/components/admin/permission-denied";
import { CategoryForm } from "@/components/admin/category-form";
import { requireAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "حوزه آموزشی جدید" };

export default async function NewCategoryPage() {
  if (isDemoMode()) return <DemoUnavailable title="حوزه آموزشی جدید" />;
  const admin = await requireAdmin();
  if (!hasPermission(admin, "MANAGE_EDUCATION")) {
    return (
      <PermissionDenied
        title="حوزه آموزشی جدید"
        message="شما اجازه مدیریت حوزه‌های آموزشی را ندارید. برای دریافت مجوز «مدیریت حوزه آموزشی» با مدیر ارشد هماهنگ کنید."
      />
    );
  }
  return (
    <>
      <Breadcrumb
        items={[
          { label: "داشبورد", href: "/admin/dashboard" },
          { label: "دسته‌های آموزشی", href: "/admin/categories" },
          { label: "حوزه جدید" },
        ]}
      />
      <div className="mt-4" />
      <PageTitle title="ایجاد حوزه آموزشی جدید" />
      <CategoryForm
        mode="create"
        defaultValues={{
          title: "",
          slug: "",
          summary: "",
          description: "",
          skills: "",
          icon: "cpu",
          image: "",
          order: 0,
          isActive: true,
        }}
      />
    </>
  );
}
