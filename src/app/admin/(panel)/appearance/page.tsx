import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { PermissionDenied } from "@/components/admin/permission-denied";
import { AppearanceForm } from "@/components/admin/appearance-form";
import { requireAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { getAdminAppearance } from "@/services/admin-appearance.service";
import { formatJalaliDate } from "@/lib/utils/persian";
import { isDemoMode } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "نمای سایت" };

export default async function AppearancePage() {
  if (isDemoMode()) return <DemoUnavailable title="نمای سایت" />;
  const admin = await requireAdmin();
  if (!hasPermission(admin, "MANAGE_APPEARANCE")) {
    return (
      <PermissionDenied
        title="نمای سایت"
        message="شما اجازه مدیریت نمای سایت را ندارید. این بخش فقط برای مدیر ارشد در دسترس است."
      />
    );
  }
  const { values, mediaOptions, updatedAt } = await getAdminAppearance();

  return (
    <>
      <PageTitle
        title="نمای سایت"
        description={
          updatedAt
            ? `تنظیم نام، پالت رنگ، لوگو و تصاویر بخش‌های عمومی سایت — آخرین ویرایش: ${formatJalaliDate(updatedAt, true)}`
            : "تنظیم نام، پالت رنگ، لوگو و تصاویر بخش‌های عمومی سایت — فقط مدیر ارشد"
        }
      />
      <AppearanceForm defaultValues={values} mediaOptions={mediaOptions} />
    </>
  );
}
