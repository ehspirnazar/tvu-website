import type { Metadata } from "next";
import { Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { NewsForm } from "@/components/admin/news-form";
import { requireAdmin } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/permissions";
import { listCategories } from "@/services/admin-news.service";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "خبر جدید" };

export default async function NewNewsPage() {
  if (isDemoMode()) return <DemoUnavailable title="خبر جدید" />;
  const admin = await requireAdmin();
  const categories = await listCategories();
  return (
    <>
      <Breadcrumb items={[{ label: "داشبورد", href: "/admin/dashboard" }, { label: "اخبار", href: "/admin/news" }, { label: "خبر جدید" }]} />
      <div className="mt-4" />
      <PageTitle title="ایجاد خبر جدید" />
      <NewsForm
        mode="create"
        categories={categories}
        canPublish={canPublishContent(admin, "NEWS")}
        defaultValues={{ title: "", slug: "", excerpt: "", content: "", contentFormat: "html", image: "", publisher: "روابط عمومی دانشگاه", categoryId: "", status: "DRAFT", isFeatured: false }}
      />
    </>
  );
}
