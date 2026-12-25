import { Alert } from "@/components/ui/form";
import { PageTitle } from "./page-title";

/** نمایش پیام نبود مجوز در صفحات پنل (کنترل واقعی در اکشن‌ها و کوئری‌ها هم انجام می‌شود). */
export function PermissionDenied({ title, message }: { title: string; message: string }) {
  return (
    <>
      <PageTitle title={title} />
      <Alert tone="danger">{message}</Alert>
    </>
  );
}
