import type { Metadata } from "next";
import { CalendarClock, LogIn, ShieldCheck } from "lucide-react";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { ProfileForm } from "@/components/admin/profile-form";
import { Alert } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { formatJalaliDate } from "@/lib/utils/persian";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "پروفایل من" };

export default async function ProfilePage() {
  if (isDemoMode()) return <DemoUnavailable title="پروفایل من" />;
  const admin = await requireAdmin({ duringPasswordChange: true });
  const info = [
    { icon: ShieldCheck, label: "نقش", value: `${ROLE_LABELS[admin.role]} (${admin.role})` },
    { icon: CalendarClock, label: "تاریخ ایجاد حساب", value: formatJalaliDate(admin.createdAt, true) },
    { icon: LogIn, label: "ورود قبلی موفق", value: admin.previousLoginAt ? formatJalaliDate(admin.previousLoginAt, true) : "اولین ورود شما" },
    { icon: LogIn, label: "ورود فعلی", value: admin.lastLoginAt ? formatJalaliDate(admin.lastLoginAt, true) : "—" },
  ];
  return (
    <>
      <PageTitle title="پروفایل من" description="مدیریت اطلاعات حساب و رمز عبور." />
      {admin.mustChangePassword && (
        <div className="mb-6">
          <Alert tone="danger">برای دسترسی به بخش‌های پنل باید ابتدا رمز عبور را تغییر دهید.</Alert>
        </div>
      )}
      <div className="grid gap-8 lg:grid-cols-3">
        <section className="rounded-[var(--radius-card)] border border-line bg-surface p-6 lg:col-span-2" aria-labelledby="acc">
          <h2 id="acc" className="mb-6 text-lg font-extrabold">اطلاعات حساب</h2>
          <ProfileForm username={admin.username} email={admin.email} passwordRequired={admin.mustChangePassword} />
        </section>
        <aside className="h-fit space-y-4 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <h2 className="text-lg font-extrabold">وضعیت حساب</h2>
          <dl className="space-y-4 text-sm">
            {info.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3">
                <Icon className="mt-1 size-4 shrink-0 text-teal" aria-hidden="true" />
                <div><dt className="text-soft">{label}</dt><dd className="font-bold">{value}</dd></div>
              </div>
            ))}
          </dl>
          <p className="border-t border-line pt-4 text-xs leading-6 text-soft">با تغییر رمز عبور، همه نشست‌های فعال باطل می‌شوند و باید دوباره وارد شوید.</p>
        </aside>
      </div>
    </>
  );
}
