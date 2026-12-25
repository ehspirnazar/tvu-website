import type { Metadata } from "next";
import { Pencil, Search, ShieldCheck, UserPlus } from "lucide-react";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { Badge, EmptyState } from "@/components/ui/misc";
import { Alert } from "@/components/ui/form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { requireAdmin } from "@/lib/auth/session";
import { PERMISSION_LABELS, ROLE_LABELS, canManageUsers } from "@/lib/auth/permissions";
import { ADMIN_USER_PAGE_SIZE, listAdminUsers } from "@/services/admin-users.service";
import { first, pageCount, parsePage } from "@/lib/utils/pagination";
import { formatJalaliDate, toFa } from "@/lib/utils/persian";
import { isDemoMode } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "کاربران و نقش‌ها" };

const ROLE_TONE = { SUPER_ADMIN: "amber", ADMIN: "teal", EDITOR: "neutral", AUTHOR: "neutral" } as const;

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (isDemoMode()) return <DemoUnavailable title="کاربران و نقش‌ها" />;
  const admin = await requireAdmin();
  if (!canManageUsers(admin)) {
    return (
      <>
        <PageTitle title="کاربران و نقش‌ها" />
        <Alert tone="danger">شما اجازه مدیریت کاربران را ندارید. برای دریافت مجوز «مدیریت کاربران» با مدیر ارشد هماهنگ کنید.</Alert>
      </>
    );
  }
  const sp = await searchParams;
  const q = first(sp.q) ?? "";
  const page = parsePage(sp.page);
  const { items, total } = await listAdminUsers({ q, page });
  const totalPages = pageCount(total, ADMIN_USER_PAGE_SIZE);

  return (
    <>
      <PageTitle
        title="کاربران و نقش‌ها"
        description={`${toFa(total)} حساب — مدیریت نقش، مجوزها و وضعیت حساب‌ها. حساب مدیر ارشد و حساب شما اینجا محافظت‌شده‌اند.`}
        actions={<ButtonLink href="/admin/users/new"><UserPlus className="size-5" aria-hidden="true" />کاربر جدید</ButtonLink>}
      />

      <form role="search" className="mb-6 flex flex-wrap gap-3">
        <label htmlFor="q" className="sr-only">جست‌وجو</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder="جست‌وجو در نام کاربری یا ایمیل…" className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3.5 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30 sm:min-w-64" />
        <Button type="submit"><Search className="size-4" aria-hidden="true" />اعمال</Button>
        {q && <ButtonLink href="/admin/users" variant="ghost">پاک کردن</ButtonLink>}
      </form>

      {items.length === 0 ? (
        <EmptyState
          title={q ? "حسابی با این جست‌وجو پیدا نشد" : "هنوز حسابی ثبت نشده است"}
          description="با دکمه «کاربر جدید» اولین حساب را بسازید."
          action={<ButtonLink href="/admin/users/new">کاربر جدید</ButtonLink>}
        />
      ) : (
        <div className="relative overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[46rem] text-sm">
            <caption className="sr-only">فهرست کاربران</caption>
            <thead className="bg-sunken text-start text-soft">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-bold">حساب</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">نقش</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">مجوزها</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">وضعیت</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">آخرین ورود</th>
                <th scope="col" className="px-4 py-3 text-start font-bold">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((u) => {
                const protectedRow = u.role === "SUPER_ADMIN" || u.id === admin.id;
                return (
                  <tr key={u.id} className="align-middle">
                    <td className="max-w-xs px-4 py-3.5">
                      <span dir="ltr" className="ltr block truncate font-bold">{u.username}</span>
                      <span dir="ltr" className="ltr block truncate text-xs text-soft">{u.email}</span>
                    </td>
                    <td className="px-4 py-3.5"><Badge tone={ROLE_TONE[u.role]}>{ROLE_LABELS[u.role]}</Badge></td>
                    <td className="px-4 py-3.5">
                      {u.role === "ADMIN" && u.permissions.length > 0 ? (
                        <span title={u.permissions.map((p) => PERMISSION_LABELS[p]).join("، ")}>
                          <Badge tone="teal">{toFa(u.permissions.length)} مجوز</Badge>
                        </span>
                      ) : (
                        <span className="text-soft">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="flex flex-wrap items-center gap-1.5">
                        {u.isActive ? <Badge tone="success">فعال</Badge> : <Badge tone="danger">غیرفعال</Badge>}
                        {u.mustChangePassword && <Badge tone="amber">تغییر رمز الزامی</Badge>}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-soft">
                      {u.lastLoginAt ? formatJalaliDate(u.lastLoginAt, true) : "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      {protectedRow ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-soft">
                          <ShieldCheck className="size-4 text-teal" aria-hidden="true" />
                          حساب محافظت‌شده
                        </span>
                      ) : (
                        <ButtonLink href={`/admin/users/${u.id}`} variant="ghost" size="sm"><Pencil className="size-4" aria-hidden="true" />ویرایش</ButtonLink>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-8">
        <Pagination base="/admin/users" params={{ q }} page={page} totalPages={totalPages} />
      </div>
    </>
  );
}
