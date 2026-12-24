import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/coming-soon";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "کاربران و نقش‌ها" };

export default async function UsersPage() {
  await requireAdmin();
  return <ComingSoon title="کاربران و نقش‌ها" description="مدیریت حساب‌های مدیر، نقش‌ها و مجوزها؛ این ماژول در ادامه پیاده‌سازی می‌شود." />;
}