import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/coming-soon";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "کتابخانه رسانه" };

export default async function MediaPage() {
  await requireAdmin();
  return <ComingSoon title="کتابخانه رسانه" description="بارگذاری و مدیریت تصویرها؛ فعلاً تصویرهای سایت از مسیرهای ایستا سرو می‌شوند و این ماژول در ادامه پیاده‌سازی می‌شود." />;
}