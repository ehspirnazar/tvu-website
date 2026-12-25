import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/form";
import { Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { UserForm, type UserFormValues } from "@/components/admin/user-form";
import { requireAdmin } from "@/lib/auth/session";
import { canManageUsers } from "@/lib/auth/permissions";
import { MANAGEABLE_ROLES } from "@/lib/validations/user";
import { getAdminUser } from "@/services/admin-users.service";
import { isObjectId } from "@/lib/utils/object-id";
import { formatJalaliDate } from "@/lib/utils/persian";
import { isDemoMode } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ویرایش کاربر" };

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  if (isDemoMode()) return <DemoUnavailable title="ویرایش کاربر" />;
  const admin = await requireAdmin();
  if (!canManageUsers(admin)) {
    return (
      <>
        <PageTitle title="ویرایش کاربر" />
        <Alert tone="danger">شما اجازه ویرایش کاربران را ندارید.</Alert>
      </>
    );
  }
  const { id } = await params;
  if (!isObjectId(id)) notFound();
  const user = await getAdminUser(id);
  // حساب مدیر ارشد و حساب خودِ مدیر از این ماژول قابل ویرایش نیستند.
  if (!user || user.role === "SUPER_ADMIN" || user.id === admin.id) notFound();

  const role = MANAGEABLE_ROLES.find((r) => r === user.role) ?? "AUTHOR";
  const defaultValues: UserFormValues = {
    username: user.username,
    email: user.email,
    role,
    permissions: [...user.permissions],
    isActive: user.isActive,
    password: "",
    newPassword: "",
  };
  return (
    <>
      <Breadcrumb
        items={[
          { label: "داشبورد", href: "/admin/dashboard" },
          { label: "کاربران و نقش‌ها", href: "/admin/users" },
          { label: `ویرایش ${user.username}` },
        ]}
      />
      <div className="mt-4" />
      <PageTitle title={`ویرایش کاربر «${user.username}»`} description={`ثبت‌نام: ${formatJalaliDate(user.createdAt, true)}`} />
      <UserForm mode="edit" id={user.id} defaultValues={defaultValues} />
    </>
  );
}
