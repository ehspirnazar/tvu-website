import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/coming-soon";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "نمای سایت" };

export default async function AppearancePage() {
  await requireAdmin();
  return <ComingSoon title="نمای سایت" description="تنظیم لوگو، هیرو، فوتر و پالت رنگ سایت — این بخش فقط برای مدیر ارشد است و در ادامه پیاده‌سازی می‌شود." />;
}