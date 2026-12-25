import type { Metadata } from "next";
import { Alert } from "@/components/ui/form";
import { Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { UserForm, type UserFormValues } from "@/components/admin/user-form";
import { requireAdmin } from "@/lib/auth/session";
import { canManageUsers } from "@/lib/auth/permissions";
import { isDemoMode } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "کاربر جدید" };

export default async function NewUserPage() {
  if (isDemoMode()) return <DemoUnavailable title="کاربر جدید" />;
  const admin = await requireAdmin();
  if (!canManageUsers(admin)) {
    return (
      <>
        <PageTitle title="کاربر جدید" />
        <Alert tone="danger">شما اجازه ایجاد کاربر ندارید.</Alert>
      </>
    );
  }
  const defaultValues: UserFormValues = {
    username: "",
    email: "",
    role: "AUTHOR",
    permissions: [],
    isActive: true,
    password: "",
    newPassword: "",
  };
  return (
    <>
      <Breadcrumb items={[{ label: "داشبورد", href: "/admin/dashboard" }, { label: "کاربران و نقش‌ها", href: "/admin/users" }, { label: "کاربر جدید" }]} />
      <div className="mt-4" />
      <PageTitle title="ایجاد کاربر جدید" description="کاربر جدید پس از اولین ورود باید رمز عبور خود را تغییر دهد." />
      <UserForm mode="create" defaultValues={defaultValues} />
    </>
  );
}
