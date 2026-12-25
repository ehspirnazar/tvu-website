import { Eye, Globe2, LayoutDashboard } from "lucide-react";
import { PageTitle } from "@/components/admin/page-title";
import { ButtonLink } from "@/components/ui/button";

/**
 * وضعیت یکنواخت بخش‌های مدیریتی در حالت نمایشی (Demo):
 * هیچ سرویسی/پایگاه داده‌ای فراخوانی نمی‌شود و هیچ کنترل نوشتنی نمایش داده نمی‌شود.
 */
export function DemoUnavailable({ title, description }: { title: string; description?: string }) {
  return (
    <>
      <PageTitle title={title} description={description ?? "این بخش در حالت نمایشی فقط‌خواندنی است."} />
      <div
        data-testid="demo-unavailable"
        className="rounded-[var(--radius-card)] border border-line bg-surface p-6 sm:p-8"
      >
        <span className="flex size-12 items-center justify-center rounded-xl bg-teal-soft text-teal">
          <Eye className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-xl font-extrabold">داده‌های نمونه — بدون امکان ویرایش</h2>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-soft">
          در حالت نمایشی (Demo) پایگاه داده متصل نیست و همه داده‌ها نمونه و ثابت هستند. ایجاد، ویرایش، حذف،
          بارگذاری رسانه و تغییر تنظیمات در این حالت غیرفعال است.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <ButtonLink href="/admin/dashboard" size="sm">
            <LayoutDashboard className="size-4" aria-hidden="true" />
            بازگشت به داشبورد
          </ButtonLink>
          <ButtonLink href="/" size="sm" variant="secondary">
            <Globe2 className="size-4" aria-hidden="true" />
            مشاهده وب‌سایت
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
