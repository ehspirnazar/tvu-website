import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2, Pencil } from "lucide-react";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { PermissionDenied } from "@/components/admin/permission-denied";
import { ActiveToggle } from "@/components/admin/active-toggle";
import { DeleteTaxonomyButton } from "@/components/admin/delete-taxonomy-button";
import { CATEGORY_ENTITY_LABEL } from "@/components/admin/taxonomy-meta";
import { FieldIconView } from "@/components/home/field-icon";
import { Badge, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { listAdminCategories } from "@/services/admin-taxonomy.service";
import { formatJalaliDate, toFa } from "@/lib/utils/persian";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "دسته‌های آموزشی" };

export default async function CategoriesPage() {
  if (isDemoMode()) return <DemoUnavailable title="دسته‌های آموزشی" />;
  const admin = await requireAdmin();
  if (!hasPermission(admin, "MANAGE_EDUCATION")) {
    return (
      <PermissionDenied
        title="دسته‌های آموزشی"
        message="شما اجازه مدیریت حوزه‌های آموزشی را ندارید. برای دریافت مجوز «مدیریت حوزه آموزشی» با مدیر ارشد هماهنگ کنید."
      />
    );
  }
  const items = await listAdminCategories();

  return (
    <>
      <PageTitle
        title="دسته‌های آموزشی"
        description={`${toFa(items.length)} حوزه آموزشی — ترتیب نمایش، فعال/غیرفعال بودن و محتوای حوزه‌های صفحه اصلی و صفحه اختصاصی هر حوزه را مدیریت کنید.`}
        actions={
          <ButtonLink href="/admin/categories/new">
            <FilePlus2 className="size-5" aria-hidden="true" />
            حوزه جدید
          </ButtonLink>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          title="هنوز حوزه آموزشی ثبت نشده است"
          description="با دکمه «حوزه جدید» اولین حوزه آموزشی را بسازید."
          action={<ButtonLink href="/admin/categories/new">حوزه جدید</ButtonLink>}
        />
      ) : (
        <div className="relative overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[48rem] text-sm">
            <caption className="sr-only">فهرست حوزه‌های آموزشی</caption>
            <thead className="bg-sunken text-soft">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-bold">ترتیب</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">حوزه</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">وضعیت</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">آخرین ویرایش</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((item) => (
                <tr key={item.id} className="align-middle">
                  <td className="ltr px-4 py-3.5 text-start font-bold tabular-nums">
                    <span className="inline-flex min-w-8 justify-center rounded-md border border-line bg-sunken px-2 py-0.5 text-xs text-soft">
                      {toFa(item.order)}
                    </span>
                  </td>
                  <td className="max-w-md px-4 py-3.5">
                    <span className="flex items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-line bg-sunken text-teal">
                        <FieldIconView name={item.icon} className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <Link href={`/admin/categories/${item.id}`} className="font-bold hover:text-teal">
                          {item.title}
                        </Link>
                        <span className="ltr mt-0.5 block truncate text-xs text-soft">/fields/{item.slug}</span>
                        <span className="mt-0.5 line-clamp-1 block text-xs text-soft">{item.summary}</span>
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-col items-start gap-1.5">
                      <ActiveToggle
                        kind="category"
                        id={item.id}
                        active={item.isActive}
                        title={item.title}
                        entityLabel={CATEGORY_ENTITY_LABEL}
                      />
                      {!item.isActive && <Badge tone="neutral">در سایت عمومی نمایش داده نمی‌شود</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-soft">{formatJalaliDate(item.updatedAt, true)}</td>
                  <td className="px-4 py-3.5">
                    <span className="flex flex-wrap items-center gap-1">
                      <ButtonLink href={`/admin/categories/${item.id}`} variant="ghost" size="sm">
                        <Pencil className="size-4" aria-hidden="true" />
                        ویرایش
                      </ButtonLink>
                      <DeleteTaxonomyButton kind="category" id={item.id} title={item.title} entityLabel={CATEGORY_ENTITY_LABEL} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
