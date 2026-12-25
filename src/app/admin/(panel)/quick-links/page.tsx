import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2, Pencil } from "lucide-react";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { PermissionDenied } from "@/components/admin/permission-denied";
import { ActiveToggle } from "@/components/admin/active-toggle";
import { DeleteTaxonomyButton } from "@/components/admin/delete-taxonomy-button";
import { QUICK_LINK_ENTITY_LABEL } from "@/components/admin/taxonomy-meta";
import { ServiceIcon } from "@/components/layout/service-icon";
import { Badge, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { listAdminQuickLinks } from "@/services/admin-taxonomy.service";
import { formatJalaliDate, toFa } from "@/lib/utils/persian";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "لینک‌های سریع" };

export default async function QuickLinksPage() {
  if (isDemoMode()) return <DemoUnavailable title="لینک‌های سریع" />;
  const admin = await requireAdmin();
  if (!hasPermission(admin, "MANAGE_QUICK_LINKS")) {
    return (
      <PermissionDenied
        title="لینک‌های سریع"
        message="شما اجازه مدیریت لینک‌های سریع را ندارید. برای دریافت مجوز «مدیریت لینک‌های سریع» با مدیر ارشد هماهنگ کنید."
      />
    );
  }
  const items = await listAdminQuickLinks();

  return (
    <>
      <PageTitle
        title="لینک‌های سریع"
        description={`${toFa(items.length)} لینک — سامانه‌های آموزشی و خدمات دانشجویی که در هدر، فوتر، منوی موبایل و بخش خدمات صفحه اصلی نمایش داده می‌شوند.`}
        actions={
          <ButtonLink href="/admin/quick-links/new">
            <FilePlus2 className="size-5" aria-hidden="true" />
            لینک جدید
          </ButtonLink>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          title="هنوز لینک سریعی ثبت نشده است"
          description="با دکمه «لینک جدید» اولین سامانه یا لینک دسترسی را اضافه کنید."
          action={<ButtonLink href="/admin/quick-links/new">لینک جدید</ButtonLink>}
        />
      ) : (
        <div className="relative overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[50rem] text-sm">
            <caption className="sr-only">فهرست لینک‌های سریع</caption>
            <thead className="bg-sunken text-soft">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-bold">ترتیب</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">لینک</th>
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
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-console text-console-gold">
                        <ServiceIcon name={item.icon} className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <Link href={`/admin/quick-links/${item.id}`} className="font-bold hover:text-teal">
                          {item.title}
                        </Link>
                        <span className="ltr mt-0.5 block truncate text-xs text-soft">{item.host}</span>
                        <span className="ltr mt-0.5 block truncate text-[0.7rem] text-soft/80">{item.href}</span>
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-col items-start gap-1.5">
                      <ActiveToggle
                        kind="quickLink"
                        id={item.id}
                        active={item.isActive}
                        title={item.title}
                        entityLabel={QUICK_LINK_ENTITY_LABEL}
                      />
                      {!item.isActive && <Badge tone="neutral">در سایت عمومی نمایش داده نمی‌شود</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-soft">{formatJalaliDate(item.updatedAt, true)}</td>
                  <td className="px-4 py-3.5">
                    <span className="flex flex-wrap items-center gap-1">
                      <ButtonLink href={`/admin/quick-links/${item.id}`} variant="ghost" size="sm">
                        <Pencil className="size-4" aria-hidden="true" />
                        ویرایش
                      </ButtonLink>
                      <DeleteTaxonomyButton kind="quickLink" id={item.id} title={item.title} entityLabel={QUICK_LINK_ENTITY_LABEL} />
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
