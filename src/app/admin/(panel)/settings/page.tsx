import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/coming-soon";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "تنظیمات" };

export default async function SettingsPage() {
  await requireAdmin();
  return <ComingSoon title="تنظیمات" description="تنظیمات عمومی سایت؛ این ماژول در ادامه پیاده‌سازی می‌شود." />;
}