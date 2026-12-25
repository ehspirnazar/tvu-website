import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { PermissionDenied } from "@/components/admin/permission-denied";
import { CategoryForm } from "@/components/admin/category-form";
import { DeleteTaxonomyButton } from "@/components/admin/delete-taxonomy-button";
import { CATEGORY_ENTITY_LABEL } from "@/components/admin/taxonomy-meta";
import { requireAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { getAdminCategoryById } from "@/services/admin-taxonomy.service";
import { formatJalaliDate } from "@/lib/utils/persian";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "ویرایش حوزه آموزشی" };

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  if (isDemoMode()) return <DemoUnavailable title="ویرایش حوزه آموزشی" />;
  const admin = await requireAdmin();
  if (!hasPermission(admin, "MANAGE_EDUCATION")) {
    return (
      <PermissionDenied
        title="ویرایش حوزه آموزشی"
        message="شما اجازه مدیریت حوزه‌های آموزشی را ندارید. برای دریافت مجوز «مدیریت حوزه آموزشی» با مدیر ارشد هماهنگ کنید."
      />
    );
  }
  const { id } = await params;
  const item = await getAdminCategoryById(id);
  if (!item) notFound();

  return (
    <>
      <Breadcrumb
        items={[
          { label: "داشبورد", href: "/admin/dashboard" },
          { label: "دسته‌های آموزشی", href: "/admin/categories" },
          { label: "ویرایش" },
        ]}
      />
      <div className="mt-4" />
      <PageTitle
        title="ویرایش حوزه آموزشی"
        description={`ایجاد: ${formatJalaliDate(item.createdAt, true)} — آخرین ویرایش: ${formatJalaliDate(item.updatedAt, true)}`}
        actions={
          <DeleteTaxonomyButton
            kind="category"
            id={item.id}
            title={item.title}
            entityLabel={CATEGORY_ENTITY_LABEL}
            redirectTo="/admin/categories"
          />
        }
      />
      <CategoryForm
        mode="edit"
        id={item.id}
        defaultValues={{
          title: item.title,
          slug: item.slug,
          summary: item.summary,
          description: item.description,
          skills: item.skills.join("\n"),
          icon: item.icon,
          image: item.image ?? "",
          order: item.order,
          isActive: item.isActive,
        }}
      />
    </>
  );
}
