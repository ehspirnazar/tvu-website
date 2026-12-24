import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/coming-soon";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "اعلان‌ها" };

export default async function NotificationsPage() {
  await requireAdmin();
  return <ComingSoon title="اعلان‌ها" description="اعلان‌های رویدادهای محتوایی و حسابی؛ این ماژول در ادامه پیاده‌سازی می‌شود." />;
}