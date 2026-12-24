import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/coming-soon";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "اطلاعیه‌ها" };

export default async function AnnouncementsPage() {
  await requireAdmin();
  return <ComingSoon title="اطلاعیه‌ها" description="مدیریت اطلاعیه‌های سایت؛ این ماژول در ادامه پیاده‌سازی می‌شود." />;
}