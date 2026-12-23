import type { Metadata } from "next";
import { Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { NewsForm } from "@/components/admin/news-form";
import { requireAdmin } from "@/lib/auth/session";
import { listCategories } from "@/services/admin-news.service";

export const metadata: Metadata = { title: "خبر جدید" };

export default async function NewNewsPage() {
  await requireAdmin();
  const categories = await listCategories();
  return (
    <>
      <Breadcrumb items={[{ label: "داشبورد", href: "/admin/dashboard" }, { label: "اخبار", href: "/admin/news" }, { label: "خبر جدید" }]} />
      <div className="mt-4" />
      <PageTitle title="ایجاد خبر جدید" />
      <NewsForm
        mode="create"
        categories={categories}
        defaultValues={{ title: "", slug: "", excerpt: "", content: "", image: "", publisher: "روابط عمومی دانشگاه", categoryId: "", status: "DRAFT", isFeatured: false }}
      />
    </>
  );
}
