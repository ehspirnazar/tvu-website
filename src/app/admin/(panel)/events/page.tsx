import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/coming-soon";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "رویدادها" };

export default async function EventsPage() {
  await requireAdmin();
  return <ComingSoon title="رویدادها" description="مدیریت رویدادها و همایش‌های دانشگاه؛ این ماژول در ادامه پیاده‌سازی می‌شود." />;
}