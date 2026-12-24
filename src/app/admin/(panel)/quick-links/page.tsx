import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/coming-soon";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "لینک‌های سریع" };

export default async function QuickLinksPage() {
  await requireAdmin();
  return <ComingSoon title="لینک‌های سریع" description="مدیریت لینک‌های دسترسی سریع (سمیاد، همیار و سایر سامانه‌ها)؛ این ماژول در ادامه پیاده‌سازی می‌شود." />;
}