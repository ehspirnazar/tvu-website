import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/coming-soon";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "دسته‌های آموزشی" };

export default async function CategoriesPage() {
  await requireAdmin();
  return <ComingSoon title="دسته‌های آموزشی" description="مدیریت دسته‌ها و حوزه‌های آموزشی و مهارتی سایت؛ این ماژول در ادامه پیاده‌سازی می‌شود." />;
}