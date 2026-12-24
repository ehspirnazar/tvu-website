import { Badge, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { PageTitle } from "./page-title";

/**
 * صفحه موقت ماژول‌های آینده: فقط توضیح صادقانه + بازگشت به داشبورد.
 * هیچ داده یا عملیات واقعی ندارد.
 */
export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <>
      <PageTitle
        title={title}
        description={description}
        actions={<Badge tone="amber">به‌زودی</Badge>}
      />
      <EmptyState
        title="این بخش هنوز فعال نشده است"
        description="این ماژول در نسخه‌های بعدی پنل مدیریت اضافه می‌شود. فعلاً هیچ داده یا عملیاتی در این صفحه وجود ندارد."
        action={
          <ButtonLink href="/admin/dashboard" variant="secondary">
            بازگشت به داشبورد
          </ButtonLink>
        }
      />
    </>
  );
}